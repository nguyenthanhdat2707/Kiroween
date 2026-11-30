#!/usr/bin/env python3
"""Host-side HTTPS allowlist proxy for sandboxed workers.

Listens on a UNIX socket (bind-mounted into the bwrap sandbox, which has no
network namespace access). Accepts only `CONNECT host:443` for hosts on the
allowlist; everything else gets 403. Every decision is logged as JSON lines on
the host, so egress is verified from outside the sandbox.

Usage: allowlist_proxy.py <unix_socket_path> <allowlist_file> <log_file>
Allowlist file: one host per line; a leading "." allows subdomains
(".googleapis.com"). Lines starting with # are ignored.
"""
import asyncio, json, os, sys, time

SOCK, ALLOW_FILE, LOG = sys.argv[1], sys.argv[2], sys.argv[3]


def load_allow():
    out = []
    for line in open(ALLOW_FILE):
        line = line.strip().lower()
        if line and not line.startswith("#"):
            out.append(line)
    return out


ALLOW = load_allow()


def allowed(host: str, port: int) -> bool:
    if port != 443:
        return False
    host = host.lower().rstrip(".")
    for a in ALLOW:
        if a.startswith("."):
            if host.endswith(a) or host == a[1:]:
                return True
        elif host == a:
            return True
    return False


def log(**kw):
    kw["ts"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    with open(LOG, "a") as f:
        f.write(json.dumps(kw) + "\n")


async def pipe(r, w):
    try:
        while True:
            data = await r.read(65536)
            if not data:
                break
            w.write(data)
            await w.drain()
    except Exception:
        pass
    finally:
        try:
            w.close()
        except Exception:
            pass


async def handle(reader, writer):
    try:
        head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 15)
    except Exception:
        writer.close()
        return
    first = head.split(b"\r\n", 1)[0].decode("latin-1", "replace")
    parts = first.split()
    if len(parts) < 2 or parts[0].upper() != "CONNECT":
        log(decision="deny", reason="non-CONNECT", request=first[:200])
        writer.write(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n")
        await writer.drain()
        writer.close()
        return
    host, _, port = parts[1].rpartition(":")
    try:
        port = int(port)
    except ValueError:
        port = -1
    if not allowed(host, port):
        log(decision="deny", host=host, port=port)
        writer.write(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n")
        await writer.drain()
        writer.close()
        return
    try:
        ur, uw = await asyncio.wait_for(asyncio.open_connection(host, port), 20)
    except Exception as e:
        log(decision="error", host=host, port=port, error=str(e)[:200])
        writer.write(b"HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n")
        await writer.drain()
        writer.close()
        return
    log(decision="allow", host=host, port=port)
    writer.write(b"HTTP/1.1 200 Connection Established\r\n\r\n")
    await writer.drain()
    await asyncio.gather(pipe(reader, uw), pipe(ur, writer))


async def main():
    if os.path.exists(SOCK):
        os.unlink(SOCK)
    server = await asyncio.start_unix_server(handle, path=SOCK)
    os.chmod(SOCK, 0o600)
    log(decision="start", allowlist=ALLOW)
    async with server:
        await server.serve_forever()


asyncio.run(main())

> ## Documentation Index
> Fetch the complete documentation index at: https://kiro.dev/llms.txt
> Use this file to discover all available pages before exploring further.

# Local command sandbox

> Limit what local agent shell commands and child processes can reach, control their network access, and optionally wrap stdio MCP servers.

The local command sandbox adds an operating-system boundary around shell commands run by Kiro's agent harness. It limits what each command and child process can reach without moving the agent itself into the sandbox.

**ℹ️ Info:** The local command sandbox is available in Kiro IDE 1.3 and later, and in Kiro CLI 2.31 and later local V3 sessions. It is off by default.

For organization-managed sandbox requirements, file modes, and network rules in Kiro CLI 3.4.0 or later and Kiro IDE 1.4.215 or later, see [Enterprise Management sandbox controls](https://kiro.dev/docs/enterprise/enterprise-management/reference.md#sandbox). Organization controls take priority over the developer-managed defaults described below.

## What the sandbox covers

The agent harness stays outside the sandbox. Before a shell command starts, [permissions](https://kiro.dev/docs/permissions.md) decide whether Kiro may run it. The sandbox then limits what the running command and its child processes can reach.

Inside the sandbox:

- Terminal commands the agent runs, and every child process they start.
- Stdio MCP server processes, when you turn on MCP wrapping. See [Wrap stdio MCP servers](#wrap-stdio-mcp-servers).

Outside the sandbox:

- The agent harness and its conversation with the model.
- Built-in file tools. Permission rules still govern what they can read and write.
- Remote HTTP and SSE MCP servers. Their network traffic does not follow sandbox rules.

The sandbox applies only to sessions running on your machine. Cloud sessions use the managed [cloud sandbox](https://kiro.dev/docs/web/sandbox.md) instead.

The sandbox reduces what a command can do; it is not a guarantee of isolation. Keep reviewing proposed commands, and keep `deny` rules for operations that must never run.

## Platform requirements

| Platform | Requirement |
| --- | --- |
| macOS | None. Kiro uses the built-in Seatbelt sandbox through `sandbox-exec`. |
| Linux | Bubblewrap (`bwrap`) on your `PATH`. Kiro does not install it. `COMMON_DEPENDENCIES`, and `DEFAULT_BLOCKED` with allowed hosts, also need `socat`. Install both through your distribution's package manager. |
| Windows | One administrator setup before `COMMON_DEPENDENCIES` or `DEFAULT_ALLOWED` can run commands. Kiro IDE prompts you to complete it. In Kiro CLI, run `/sandbox setup`. `DEFAULT_BLOCKED` works before setup. |

When the platform backend is missing, Kiro reports the sandbox as unavailable. Commands then run without operating-system isolation unless the current mode requires protection.

## Use the sandbox

    IDE
    CLI

Select **Sandbox** in the status bar. In Kiro IDE 1.4.51 and earlier, this item is labeled **Command sandbox**. Kiro opens the active configuration file: the project file when one exists, otherwise your global file. If neither file exists, Kiro creates a global file containing ``.

To open the global file directly, run **Open User Sandbox Config (JSON)** from the command palette.

Set `enabled` to `true`, then choose a network mode:

```json
{
  "enabled": true,
  "networkAccess": "COMMON_DEPENDENCIES"
}
```

Save the file. Valid changes apply to the running session. The status bar shows **Applying**, then **Active**.

| State | Meaning |
| --- | --- |
| **Off** | No active configuration enables the sandbox. |
| **Active** | Commands use the current sandbox and network mode. |
| **Applying** | Kiro is applying a configuration change. |
| **Error** | The change failed. The prior settings stay active. |
| **Unavailable** | The platform backend is missing. Without a sandbox requirement, commands may run without operating-system isolation. With an organization requirement on a compatible client, commands are refused until protection is restored. |

The tooltip also reports when requested MCP wrapping is unavailable.

Run `/sandbox` in a local V3 session to open the settings panel. You can also use a subcommand directly:

```text
/sandbox                  Open sandbox settings
/sandbox on               Enable the global sandbox
/sandbox off              Disable the global sandbox
/sandbox project on       Enable the sandbox for this project
/sandbox project off      Write enabled:false for this project
/sandbox network          Choose the network mode
/sandbox setup            Run the Windows administrator setup
```

An active global policy stays enabled when a project file sets `enabled` to `false`. Changes apply to the running session without a restart.

<h3 id="use-local-autonomous-mode">Use local autonomous mode</h3>

Run `/autonomous on` when you want Kiro to work through a local task without asking you to approve each shell command. Kiro switches to the Default agent and turns on the local command sandbox before autonomous work starts. The forced sandbox starts with outbound network access blocked. Active global and project settings can only tighten that policy.

If Kiro cannot confirm sandbox protection, autonomous mode does not start. If protection is lost later, Kiro leaves autonomous mode before commands continue. Run `/autonomous off` to end autonomous mode. The sandbox stays on.

<h3 id="require-the-sandbox-in-headless-runs">Require the sandbox in headless runs</h3>

Headless V3 sessions read the same global and project `sandbox.json` files. A resolved configuration with `enabled: true` requests sandboxing without an extra flag. Without a sandbox requirement, a failed activation warns and continues without sandboxing. If optional MCP wrapping fails, shell commands stay protected, but affected MCP servers do not. With organization `sandbox.required` on a compatible client, commands and local stdio MCP servers cannot proceed outside the sandbox; fix the activation or wrapping failure instead.

For scripts and CI that must stop without all requested protection, pass `--sandbox`. It requires `--no-interactive` or `--output-format stream-json`:

```bash
kiro-cli chat --v3 --sandbox --no-interactive "Run the test suite and summarize failures"
```


```bash
kiro-cli chat --v3 --sandbox --output-format stream-json "Update dependencies" > events.jsonl
```

With `--sandbox`, the run fails before the task starts when the command sandbox cannot activate. It also fails when the configuration requests MCP wrapping and wrapping is unavailable. See [Headless mode](https://kiro.dev/docs/cli/headless.md) for other non-interactive options.

## Configuration

Both clients read `sandbox.json` at global and project levels:

| Scope | Path | Use for |
| --- | --- | --- |
| Global | Kiro IDE: `~/.kiro/settings/sandbox.json`. Kiro CLI: `$KIRO_HOME/settings/sandbox.json` when set, otherwise `~/.kiro/settings/sandbox.json`. | Your default policy across projects. |
| Project | `<workspace-root>/.kiro/settings/sandbox.json` | Turning the sandbox on, or tightening it, for one repository. |

In a multi-root IDE workspace, only the first workspace folder supplies the project file.

### Keys

| Key | Required | Values | Default |
| --- | --- | --- | --- |
| `enabled` | Yes | `true`, `false` | |
| `networkAccess` | No | `DEFAULT_BLOCKED`, `COMMON_DEPENDENCIES`, `DEFAULT_ALLOWED` | `DEFAULT_BLOCKED` |
| `mcpSandboxing` | No | `true`, `false` | `false` |

`networkAccess` values are case-sensitive. Unknown keys are ignored.

### How global and project settings combine

- When the global policy is active, a project file can only tighten it. A project cannot set `enabled` to `false`, choose a more open network mode, or turn off MCP wrapping enabled globally.
- When the global file is absent or has `enabled: false`, a project file with `enabled: true` turns on the sandbox for that project.

A repository you clone cannot use its project file to open network access or disable an active global sandbox policy.

## Network modes

`networkAccess` sets the starting point for outbound network access from sandboxed commands. Your `sandbox_network` permission rules refine it.

| Mode | Outbound network |
| --- | --- |
| `DEFAULT_BLOCKED` | Blocked, except hosts allowed by a `sandbox_network` rule. This is the default. |
| `COMMON_DEPENDENCIES` | Common package, source, build, and container services are reachable. Other hosts stay blocked unless a rule allows them. |
| `DEFAULT_ALLOWED` | Open by default. Do not rely on developer-managed host filtering in this mode. In organization-managed sessions using Kiro CLI 3.4.0 or later or Kiro IDE 1.4.215 or later, matching organization network denies still block access. |

Use `DEFAULT_BLOCKED` for the tightest network control. Use `COMMON_DEPENDENCIES` when normal installs and builds need common development services. Use `DEFAULT_ALLOWED` only when network filtering is not required.

### Allow specific hosts

`sandbox_network` is a [permission capability](https://kiro.dev/docs/permissions.md#sandbox-network-rules). Keep a specific `deny` before a broader wildcard `allow` for compatibility with first-match host filters. In organization-managed sessions using Kiro CLI 3.4.0 or later or Kiro IDE 1.4.215 or later, a matching organization deny wins regardless of developer-rule order.

Patterns are case-insensitive. They support exact host names and `*.suffix` wildcards.

```yaml
# ~/.kiro/settings/permissions.yaml
rules:
  - capability: sandbox_network
    match: ['packages.internal.example.com']
    effect: allow

  # Keep this rule before the wildcard below.
  - capability: sandbox_network
    match: ['uploads.example-corp.net']
    effect: deny

  - capability: sandbox_network
    match: ['*.example-corp.net']
    effect: allow
```

Workspace rules in `~/.kiro/workspace-roots/<hash>/permissions.yaml` work the same way for one project.

`sandbox_network` is not part of the `all` meta-capability. `capability: all, effect: allow` does not open sandboxed network access. Your `fs_read` and `fs_write` rules also shape which paths sandboxed commands can see and write.

## Wrap stdio MCP servers

Set `mcpSandboxing` to `true` to start stdio MCP server processes inside the same sandbox as shell commands:

```json
{
  "enabled": true,
  "networkAccess": "DEFAULT_BLOCKED",
  "mcpSandboxing": true
}
```

Remote HTTP and SSE MCP servers are not affected. Changing `mcpSandboxing` restarts local MCP servers, which can take about a minute. If optional wrapping fails for a server, command sandboxing stays active and Kiro reports that the server is not covered. With an organization sandbox requirement on a compatible client, an unwrapped local stdio server is refused instead.

A project cannot turn off MCP wrapping enabled globally. Set it globally when you want it across projects, or in one project file when only that repository needs it. See [MCP security best practices](https://kiro.dev/docs/mcp/security.md) for broader server guidance.

## Errors and recovery

**A command cannot reach a host.** Add a `sandbox_network` allow rule. You can also use `COMMON_DEPENDENCIES` for a common development service.

**The sandbox is unavailable.** On Linux, check that `bwrap` is on your `PATH`. Install `socat` when proxy filtering is needed. On Windows, complete the administrator setup. Without a sandbox requirement, commands may run without operating-system isolation until you fix the cause. With an organization requirement on a compatible client, commands are refused. After fixing it, reload the IDE window or start a new CLI session.

**Windows refuses `COMMON_DEPENDENCIES` or `DEFAULT_ALLOWED`.** Complete the one-time setup from the IDE prompt, or run `/sandbox setup` in CLI. You can use `DEFAULT_BLOCKED` before setup. If setup fails because policy blocks programs in `%TEMP%`, update to Kiro CLI 2.31.1 or later and run it again. From 2.31.1, setup runs outside the temporary folder.

**MCP servers are not covered.** Wrapping failed for one or more stdio servers. Shell command sandboxing remains active. Optional wrapping can leave a server uncovered; an organization sandbox requirement on a compatible client refuses that server instead. Check the server command and MCP logs or status. Saving a changed `mcpSandboxing` value restarts local MCP servers.

    IDE
    CLI

**The status bar shows Error.** The file is malformed or unreadable, or Kiro could not apply the change. Prior settings stay active. Fix the JSON and save it again. Use **Reload Window** when Kiro offers it.

**Kiro shows "Sandbox protection paused".** Choose **Retry** after fixing the cause or **Open settings** to review the configuration. When your organization does not require the sandbox, **Continue without sandboxing for this session** can proceed without changing saved settings. With an organization requirement on a compatible client, protection must be restored before commands or local stdio MCP servers continue. Choose **Exit** to end the session.

**A project file is invalid.** Kiro warns you and ignores that project file. The global policy stays active. An invalid global file makes sandbox configuration unavailable until you fix it.

**A headless run with `--sandbox` exits early.** Kiro could not activate the command sandbox, or requested MCP wrapping was unavailable. Fix the named cause. If MCP wrapping is not required, review the reduced protection before setting `mcpSandboxing` to `false`.

## Related

- [Permissions](https://kiro.dev/docs/permissions.md) for `sandbox_network`, `fs_read`, and `fs_write`
- [Headless mode](https://kiro.dev/docs/cli/headless.md) for non-interactive CLI runs
- [MCP security best practices](https://kiro.dev/docs/mcp/security.md) for local and remote servers
- [How Kiro works](https://kiro.dev/docs/how-kiro-works.md) for the agent harness

(() => {
  const btn = document.getElementById('grant');
  const status = document.getElementById('status');

  async function requestAccess() {
    btn.disabled = true;
    status.className = '';
    status.textContent = 'Requesting camera and microphone…';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const kinds = stream.getTracks().map(t => t.kind);
      stream.getTracks().forEach(t => t.stop());
      status.className = 'ok';
      status.textContent = `Ready (${kinds.join(' + ')} granted). Open https://excalidraw.com to start drawing.`;
    } catch (err) {
      btn.disabled = false;
      status.className = 'bad';
      status.textContent = `Permission failed (${err?.name || 'Error'}: ${err?.message || String(err)}). Click "Allow Camera & Microphone" and choose Allow.`;
    }
  }

  btn.addEventListener('click', () => { void requestAccess(); });
  void requestAccess();
})();

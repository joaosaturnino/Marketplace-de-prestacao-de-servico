const streams = new Set();
const heartbeatIntervalMs = 25_000;

function writeFrame(stream, frame) {
  const { response } = stream;
  if (response.destroyed || response.writableEnded) {
    stream.cleanup();
    return;
  }
  if (!response.write(frame)) {
    response.end();
    stream.cleanup();
  }
}

export function attachLiveUpdateStream(response) {
  const stream = {
    response,
    heartbeat: null,
    cleanup: null
  };
  const cleanup = () => {
    if (!streams.delete(stream)) return;
    clearInterval(stream.heartbeat);
    response.off('close', cleanup);
  };
  stream.cleanup = cleanup;
  stream.heartbeat = setInterval(() => {
    writeFrame(stream, ': keep-alive\n\n');
  }, heartbeatIntervalMs);
  stream.heartbeat.unref();
  streams.add(stream);
  response.once('close', cleanup);
  writeFrame(stream, 'retry: 5000\nevent: ready\ndata: {}\n\n');
}

export function publishLiveUpdate() {
  for (const stream of streams) {
    writeFrame(stream, 'event: changed\ndata: {}\n\n');
  }
}

export function closeLiveUpdateStreams() {
  for (const stream of [...streams]) {
    writeFrame(stream, 'event: shutdown\ndata: {}\n\n');
    if (!stream.response.destroyed && !stream.response.writableEnded) stream.response.end();
    stream.cleanup();
  }
}

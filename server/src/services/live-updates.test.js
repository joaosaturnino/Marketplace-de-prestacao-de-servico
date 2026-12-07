import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { attachLiveUpdateStream, closeLiveUpdateStreams, publishLiveUpdate } from './live-updates.js';

function createResponse() {
  const response = new EventEmitter();
  response.frames = [];
  response.destroyed = false;
  response.writableEnded = false;
  response.write = (frame) => { response.frames.push(frame); return true; };
  response.end = () => { response.writableEnded = true; response.emit('close'); };
  return response;
}

test('streams only generic change notifications and removes closed clients', () => {
  const response = createResponse();
  attachLiveUpdateStream(response);
  publishLiveUpdate();
  assert.deepEqual(response.frames, [
    'retry: 5000\nevent: ready\ndata: {}\n\n',
    'event: changed\ndata: {}\n\n'
  ]);

  response.emit('close');
  publishLiveUpdate();
  assert.equal(response.frames.length, 2);
});

test('closes all live update streams during server shutdown', () => {
  const response = createResponse();
  attachLiveUpdateStream(response);
  closeLiveUpdateStreams();
  assert.equal(response.writableEnded, true);
  assert.equal(response.frames.at(-1), 'event: shutdown\ndata: {}\n\n');
});

test('disconnects slow clients instead of buffering unbounded update events', () => {
  const response = createResponse();
  response.write = (frame) => { response.frames.push(frame); return false; };
  attachLiveUpdateStream(response);
  assert.equal(response.writableEnded, true);
  publishLiveUpdate();
  assert.equal(response.frames.length, 1);
});

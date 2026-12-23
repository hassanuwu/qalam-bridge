import assert from "node:assert/strict";
import { test } from "node:test";
import { describeReply } from "../src/reply.ts";
import { checkDeviceToken, checkServerUrl } from "../src/server-url.ts";

test("server sent the alert", () => {
  assert.equal(describeReply(200, '{"saved":true,"alert":"sent"}'), "Synced. A change was found and the alert was sent.");
});

test("alert pending", () => {
  assert.match(describeReply(200, '{"saved":true,"alert":"pending","fire_status":500}'), /will be retried/);
});

test("nothing changed", () => {
  assert.equal(describeReply(200, '{"saved":true,"alert":"none"}'), "Synced. Nothing changed.");
});

test("wrong device token", () => {
  assert.equal(describeReply(401, '{"error":"wrong or missing device token"}'), "The server refused the device token. Check Settings.");
});

test("validation error shows the server's reason", () => {
  assert.equal(describeReply(400, '{"error":"attendance.data: duplicate course"}'), "The server answered 400: attendance.data: duplicate course.");
});

test("non-JSON answer still gives the status", () => {
  assert.equal(describeReply(404, "Not found"), "The server answered 404.");
});

test("server address: the deployed Worker address is accepted", () => {
  assert.equal(checkServerUrl(" https://qalam-bridge.qalam-bridge-server.workers.dev "), null);
});

test("server address: http, other hosts and junk are refused", () => {
  assert.match(checkServerUrl("http://qalam-bridge.qalam-bridge-server.workers.dev")!, /https/);
  assert.match(checkServerUrl("https://example.com")!, /must be https:\/\/qalam-bridge/);
  assert.match(checkServerUrl("https://someone-else.workers.dev")!, /must be https:\/\/qalam-bridge/);
  assert.match(checkServerUrl("not a url")!, /not a web address/);
});

test("JSON that is not an object does not crash", () => {
  assert.equal(describeReply(500, "null"), "The server answered 500.");
  assert.equal(describeReply(200, "42"), "Synced. Nothing changed.");
});

test("server address: user name, path, query and fragment are refused", () => {
  for (const bad of [
    "https://me:pw@qalam-bridge.qalam-bridge-server.workers.dev",
    "https://qalam-bridge.qalam-bridge-server.workers.dev/sync",
    "https://qalam-bridge.qalam-bridge-server.workers.dev/?x=1",
    "https://qalam-bridge.qalam-bridge-server.workers.dev/#x",
  ]) {
    assert.match(checkServerUrl(bad)!, /nothing after it/, bad);
  }
});

test("device token of only spaces is refused", () => {
  assert.equal(checkDeviceToken("   "), "Enter the device token.");
  assert.equal(checkDeviceToken("abc"), null);
});

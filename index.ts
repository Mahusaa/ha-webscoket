import dotenv from "dotenv";
dotenv.config();
let lastEventTimestamp: number | null = null;

const token = process.env.HOME_ASSISTANT_AUTH_TOKEN;
if (!token) {
  console.error("Error: process.env.HOME_ASSISTANT_AUTH_TOKEN is required");
  process.exit(1);
}

const url = "ws://hijau001.ferbos-dev.com/api/websocket";
const socket = new WebSocket(url);

/* Utils */

function send(payload: object) {
  socket.send(JSON.stringify(payload));
}

function authenticate() {
  send({
    type: "auth",
    access_token: token,
  });
}

function subscribeToEvents(eventType?: string) {
  send({
    id: 1 /* any number is ok, an integer that the caller can use to correlate messages to responses. */,
    type: "subscribe_events",
    event_type: eventType,
  });
}

/* Program */



function handleEntityEvent(event: MessageEvent, targetEntityId: string) {
  const data = JSON.parse(event.data);

  if (data.type === "event" && data.event.data.entity_id === targetEntityId) {
    const now = Date.now()


    if (lastEventTimestamp !== null) {
      const durationMs = now - lastEventTimestamp;
      console.log(`[${targetEntityId}] Duration since last change: ${durationMs} ms (${(durationMs / 1000).toFixed(2)} s)`);
    } else {
      console.log(`[${targetEntityId}] First state change received.`);
    }

    const oldTemp = parseFloat(data.event.data.old_state?.state);
    const newTemp = parseFloat(data.event.data.new_state?.state);

    if (!isNaN(oldTemp) && !isNaN(newTemp)) {
      console.log(`[${targetEntityId}] CO2 changed: ${oldTemp}ppm → ${newTemp}°ppm`);
    }
    lastEventTimestamp = now;
  }
}



const targetEntityId = "sensor.temperature_pak_weno_co2";

socket.addEventListener("message", (event) => {
  handleEntityEvent(event, targetEntityId)
});

socket.onopen = async function(event) {
  console.log("WebSocket connection opened:", event);
  authenticate();
  subscribeToEvents();
};

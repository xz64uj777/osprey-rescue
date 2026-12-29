// Mission definitions + state machine
export const MISSIONS = [
  {
    id: 'boat1',
    title: 'Coastal Boat Rescue',
    brief: 'Locate the boat and extract the survivor',
    target: { x: -320, y: 1.4, z: 220 },
    pickupRadius: 28,
    pickupAlt: 9,
    returnRadius: 20
  },
  {
    id: 'shore',
    title: 'Shore Extraction',
    brief: 'Survivor on the rocky shore — approach carefully',
    target: { x: 180, y: 2.5, z: -280 },
    pickupRadius: 22,
    pickupAlt: 8,
    returnRadius: 20
  },
  {
    id: 'farboat',
    title: 'Distant Vessel',
    brief: 'Long-range rescue. Watch your fuel',
    target: { x: -520, y: 1.4, z: 410 },
    pickupRadius: 30,
    pickupAlt: 10,
    returnRadius: 22
  }
];

export function createMissionManager(setText) {
  let index = 0;
  let phase = 'brief'; // brief | goto | return | complete
  let target = new THREE.Vector3();
  let done = false;

  function load(i) {
    index = ((i % MISSIONS.length) + MISSIONS.length) % MISSIONS.length;
    const m = MISSIONS[index];
    phase = 'brief';
    done = false;
    target.set(m.target.x, m.target.y, m.target.z);
    setText(`${m.title}\n${m.brief}`);
    // brief lasts a moment then auto-starts
    setTimeout(() => {
      if (phase === 'brief') {
        phase = 'goto';
        setText(`Rescue the target · ${m.title}`);
      }
    }, 2200);
  }

  function update(pos, onGround, fuel) {
    if (done || phase === 'brief') return;

    const m = MISSIONS[index];
    const d = pos.distanceTo(target);

    if (phase === 'goto' && d < m.pickupRadius && pos.y < m.pickupAlt) {
      phase = 'return';
      target.set(0, 4, 0); // back to pad
      setText('Survivor aboard — return to pad');
    }

    if (phase === 'return' && d < m.returnRadius && onGround) {
      phase = 'complete';
      done = true;
      const fuelLeft = Math.round(fuel * 100);
      setText(`Mission complete · Fuel ${fuelLeft}%\nTap Next for next mission`);
    }
  }

  function next() {
    load(index + 1);
  }

  function restart() {
    load(index);
  }

  // start first mission
  load(0);

  return {
    get phase() { return phase; },
    get target() { return target; },
    get done() { return done; },
    get current() { return MISSIONS[index]; },
    update,
    next,
    restart,
    load
  };
}

// THREE is expected to be global or imported by the caller
import * as THREE from 'three';

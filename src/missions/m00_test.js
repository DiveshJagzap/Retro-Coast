import { P } from '../player/player.js';
import { registerMission } from './engine.js';

// Stage 26 Starter Mission (repeatable test contract from Brian at Dot's Diner).
// Verifies the full state machine: marker trigger -> briefing -> GPS -> checkpoints -> payout/fail/retry -> clean teardown.

const PAWN_CHECKPOINT = { x: 53.5, z: -15.5, r: 5.8 };
const DINER_RETURN    = { x: -4.0, z: -15.5, r: 5.8 };

export const TEST_MISSION = registerMission({
  id: 'test_run',
  title: 'KEY LENTO ERRAND',
  giver: 'BRIAN',
  brief: 'Quick test run across the strip: grab the parcel outside the Pawn & Gun Shop, then bring it back to Dot\'s Diner.',
  reward: 250,
  timeLimit: 120,
  repeatable: true,
  marker: {
    x: 9.2,
    z: -19.6,
    r: 2.8,
    color: 0x2ee6a8,
    label: 'TEST ERRAND'
  },
  onStart(ctx) {
    ctx.data.step = 0;
    ctx.setObjective({
      x: PAWN_CHECKPOINT.x,
      z: PAWN_CHECKPOINT.z,
      r: PAWN_CHECKPOINT.r,
      label: 'Go to Pawn & Gun Shop',
      progress: '1/2',
      color: 0x2ee6a8
    });
  },
  onUpdate(ctx) {
    if (ctx.data.step === 0) {
      if (Math.hypot(P.x - PAWN_CHECKPOINT.x, P.z - PAWN_CHECKPOINT.z) <= PAWN_CHECKPOINT.r) {
        ctx.data.step = 1;
        ctx.setObjective({
          x: DINER_RETURN.x,
          z: DINER_RETURN.z,
          r: DINER_RETURN.r,
          label: "Return parcel to Dot's Diner",
          progress: '2/2',
          color: 0xf9c74f
        });
      }
    } else if (ctx.data.step === 1) {
      if (Math.hypot(P.x - DINER_RETURN.x, P.z - DINER_RETURN.z) <= DINER_RETURN.r) {
        ctx.complete(250);
      }
    }
  }
});

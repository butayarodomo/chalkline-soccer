/**
 * Drains stamina during relentless sprinting/pressing and rewards disciplined shape with recovery.
 */
export function updateStaminaPressTax(p, isSprinting, inActiveTrap, dt) {
  if (p.role === 'GK') {
    p.stamina = Math.min(1, p.stamina + 0.14 * dt);
    p.tiredFlag = false;
    return;
  }

  if (isSprinting && p.stride > 0.45) {
    const trapTax = inActiveTrap ? 0.08 : 0;
    p.stamina = Math.max(0.05, p.stamina - (0.21 + trapTax) * dt);
  } else {
    const recoverRate = p.stride < 0.35 ? 0.13 : 0.08;
    p.stamina = Math.min(1.0, p.stamina + recoverRate * dt);
  }

  if (p.stamina < 0.24) p.tiredFlag = true;
  else if (p.stamina > 0.38) p.tiredFlag = false;
}

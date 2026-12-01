const $ = id => document.getElementById(id);
const cv = $('game-canvas'), ov = $('overlay'), oc = ov.getContext('2d'), mc = $('minimap').getContext('2d');
const gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
if (!gl)
    alert('Your browser does not support WebGL, which this 3D game needs.');
const ORDER = ['wood', 'weld', 'elec', 'proj'];
let W = 1, H = 1, S = 'menu', world = null, bag = [], bagSel = 0, bagOpen = false, K = {}, hudT = 0, toastT = 0, locked = false, VP = null, eye = [0, 1.65, 0], fwd = [0, 0, -1], now = 0;
const rnd = Math.random;

/* ---------- Tools: [icon, name, description, commonly used for] ---------- */
const T = {
    saw: ['🪚', 'Hand Saw', 'A toothed blade that cuts wood.', 'Cutting boards and planks.'],
    tape: ['📏', 'Tape Measure', 'A retractable, lockable ruler.', 'Measuring length before cutting.'],
    hammer: ['🔨', 'Claw Hammer', 'A weighted head with a claw for nails.', 'Driving and pulling nails.'],
    pencil: ['✏️', "Carpenter's Pencil", 'A flat pencil that will not roll.', 'Marking cut lines.'],
    square: ['📐', 'Try Square', 'A right-angle guide.', 'Marking and checking 90 degree corners.'],
    clamp: ['🗜️', 'Clamp', 'Grips a workpiece so it cannot move.', 'Holding parts while glue dries or metal is joined.'],
    driver: ['🪛', 'Screwdriver', 'Turns screws with a shaped tip.', 'Fastening screws and terminals.'],
    drill: ['🛠️', 'Power Drill', 'Spins a bit to make holes.', 'Drilling pilot holes before screwing.'],
    sand: ['🟫', 'Sandpaper', 'Paper coated with grit.', 'Smoothing rough wood and splinters.'],
    glue: ['🧴', 'Wood Glue', 'A strong adhesive for wood joints.', 'Bonding joints permanently.'],
    chisel: ['🔪', 'Wood Chisel', 'A sharp flat blade struck with a mallet.', 'Cutting joints and slots.'],
    plane: ['🪵', 'Hand Plane', 'A blade set in a flat body.', 'Shaving wood flat and smooth.'],
    level: ['⚖️', 'Spirit Level', 'A tube with a bubble that shows flat or upright.', 'Checking surfaces are level.'],
    paint: ['🖌️', 'Paint Brush', 'Bristles for spreading paint.', 'Painting and sealing finished projects.'],
    helmet: ['🪖', 'Welding Helmet', 'A dark-lens mask that shields eyes and face.', 'Protecting from arc light and sparks.'],
    gloves: ['🧤', 'Welding Gloves', 'Thick heat-resistant leather gloves.', 'Handling hot metal safely.'],
    apron: ['🥼', 'Leather Apron', 'A heavy apron that blocks sparks.', 'Protecting the body while welding.'],
    ext: ['🧯', 'Fire Extinguisher', 'Sprays agent onto small fires.', 'Fire safety in workshops.'],
    grinder: ['⚙️', 'Angle Grinder', 'A spinning disc that cuts and smooths metal.', 'Cutting and cleaning metal.'],
    welder: ['🔥', 'Arc Welder', 'Makes an electric arc that melts metal.', 'Joining metal parts.'],
    chip: ['🔨', 'Chipping Hammer', 'A pointed hammer for slag.', 'Knocking slag off a cooled weld.'],
    brush: ['🧹', 'Wire Brush', 'Stiff metal bristles.', 'Cleaning metal and finished welds.'],
    meter: ['📟', 'Multimeter', 'Measures voltage, current and continuity.', 'Checking if a wire is live.'],
    lock: ['🔒', 'Lockout Tag', 'A lock and tag for a breaker.', 'Stopping others from switching power on.'],
    igloves: ['🧤', 'Insulated Gloves', 'Rubber gloves rated for voltage.', 'Protecting hands from shock.'],
    cutter: ['✂️', 'Wire Cutters', 'Sharp-jawed pliers.', 'Cutting cable cleanly.'],
    stripper: ['🧵', 'Wire Stripper', 'Removes insulation without cutting the wire.', 'Exposing wire ends for connection.'],
    pliers: ['🪝', 'Pliers', 'Gripping jaws that bend and twist.', 'Bending wire and making loops.'],
    etape: ['🎞️', 'Insulating Tape', 'Non-conductive tape.', 'Covering bare wire joints.'],
    bulb: ['💡', 'Light Bulb', 'A lamp that glows when current flows.', 'Lighting.'],
    jbox: ['📦', 'Junction Box', 'A box that holds wire connections.', 'Housing outlets and splices safely.'],
    breaker: ['🎛️', 'Circuit Breaker', 'Cuts power when current is too high.', 'Protecting circuits from overload.'],
    conduit: ['🚰', 'Conduit Pipe', 'A tube that holds wires.', 'Protecting installed cable.'],
    plan: ['📝', 'Blueprint / Plan', 'A drawing with sizes and parts.', 'Planning a project before building.']
};

/* ---------- Mission goals: [finished icon, mission text] ---------- */
const G = {
    door: ['🚪', 'Escape the room'], plank: ['🪵', 'Cut a plank to fix the floor'], ladder: ['🪜', 'Build a ladder'], chair: ['🪑', 'Build a chair'], table: ['🍽️', 'Build a table'],
    cabinet: ['🗄️', 'Build a cabinet'], hinge: ['🚪', 'Repair the gate hinge'], lamp: ['💡', 'Install a ceiling light'], switch: ['🔘', 'Wire a light switch'], outlet: ['🔌', 'Install an outlet'],
    room: ['🏠', 'Wire a whole room'], toolbox: ['🧰', 'Build a toolbox'], bird: ['🐦', 'Build a birdhouse'], shelf: ['📚', 'Build a bookshelf'], gate: ['🚧', 'Fabricate a metal gate']
};
const mission = L => G[L.g][1] + (L.g === 'door' ? '' : ' and escape the laboratory');
const Lv = (t, g, s, st, x) => ({ t, g, s, st, x });

/* ---------- Competencies: 6 levels each, basic to advanced ---------- */
const C = {
    wood: { n: 'Woodworking', ic: '🪵', L: [
        Lv('Boarded Door', 'door', 'Planks are nailed across the exit. Learn your first tool.', [['Which tool cuts through wood?', 'saw']], ['tape', 'hammer']),
        Lv('Measure and Mark', 'plank', 'Cut a plank so it fits the gap in the floor.', [['Measure the gap first.', 'tape'], ['Mark the cut line.', 'pencil'], ['Cut along the line.', 'saw']], ['hammer', 'glue']),
        Lv('Build a Ladder', 'ladder', 'You need a ladder to reach the high escape hatch.', [['Measure the side rails.', 'tape'], ['Mark where each rung goes at 90 degrees.', 'square'], ['Cut rails and rungs.', 'saw'], ['Nail each rung in place.', 'hammer'], ['Smooth the splinters.', 'sand']], ['clamp', 'driver']),
        Lv('Build a Chair', 'chair', 'Build a sturdy chair to reach the key on the high shelf.', [['Measure the legs.', 'tape'], ['Cut the legs and seat.', 'saw'], ['Check the legs are square.', 'square'], ['Make pilot holes.', 'drill'], ['Drive the screws.', 'driver'], ['Smooth the seat.', 'sand']], ['hammer', 'glue', 'paint']),
        Lv('Build a Table', 'table', 'Build a flat, strong table to climb to the vent.', [['Measure the top and legs.', 'tape'], ['Cut the pieces.', 'saw'], ['Check the corners are square.', 'square'], ['Spread glue on the joints.', 'glue'], ['Hold the joints while the glue dries.', 'clamp'], ['Check the top is flat.', 'level']], ['chisel', 'hammer']),
        Lv('Master Cabinet', 'cabinet', 'Build a cabinet with fitted joints to unlock the final door.', [['Read the cabinet drawings.', 'plan'], ['Cut the panels.', 'saw'], ['Cut the joint slots.', 'chisel'], ['Shave the edges smooth.', 'plane'], ['Glue the joints.', 'glue'], ['Clamp the frame.', 'clamp'], ['Finish by sanding.', 'sand']], ['hammer', 'drill', 'level'])] },
    weld: { n: 'Welding', ic: '🔥', L: [
        Lv('Gear Up', 'door', 'The safety gate only opens for properly dressed welders.', [['Protect your eyes and face.', 'helmet'], ['Protect your hands.', 'gloves'], ['Protect your body from sparks.', 'apron']], ['ext', 'brush']),
        Lv('Fire Safety', 'door', 'A small fire blocks the exit.', [['Put out the small fire.', 'ext'], ['Protect your eyes before you continue.', 'helmet']], ['gloves', 'tape']),
        Lv('Cut and Prepare', 'door', 'A chain locks the gate.', [['Wear eye protection.', 'helmet'], ['Wear hand protection.', 'gloves'], ['Cut the chain.', 'grinder']], ['welder', 'ext']),
        Lv('Strike an Arc', 'hinge', 'A gate hinge snapped. Weld it back.', [['Hold the hinge steady.', 'clamp'], ['Protect your eyes.', 'helmet'], ['Join the metal.', 'welder'], ['Remove the slag.', 'chip'], ['Clean the weld.', 'brush']], ['hammer', 'ext']),
        Lv('Weld a Ladder', 'ladder', 'Weld a steel ladder to reach the roof hatch.', [['Measure the steel bars.', 'tape'], ['Cut the bars.', 'grinder'], ['Clamp the rung in place.', 'clamp'], ['Wear your mask.', 'helmet'], ['Weld the rung.', 'welder'], ['Chip off the slag.', 'chip']], ['sand', 'ext']),
        Lv('Steel Table Frame', 'table', 'Fabricate a steel frame to climb to the vent.', [['Read the frame drawing.', 'plan'], ['Measure the tubes.', 'tape'], ['Cut them to size.', 'grinder'], ['Clamp the corners.', 'clamp'], ['Join with the welder.', 'welder'], ['Chip the slag.', 'chip'], ['Brush clean.', 'brush']], ['saw', 'level', 'ext'])] },
    elec: { n: 'Electrical Installations', ic: '💡', L: [
        Lv('Is It Live?', 'door', 'An electric lock buzzes. Make it safe first.', [['Check for voltage.', 'meter'], ['Protect your hands.', 'igloves'], ['Stop anyone switching the power on.', 'lock']], ['saw', 'driver']),
        Lv('Prepare Wires', 'door', 'A cable blocks the control panel.', [['Cut the cable cleanly.', 'cutter'], ['Expose the wire ends.', 'stripper'], ['Cover the bare joint.', 'etape']], ['hammer', 'bulb']),
        Lv('Install a Light', 'lamp', 'Install a ceiling light so you can see the exit code.', [['Lock out the power.', 'lock'], ['Test that it is dead.', 'meter'], ['Strip the wire ends.', 'stripper'], ['Tighten the terminals.', 'driver'], ['Fit the bulb.', 'bulb']], ['plane', 'pliers']),
        Lv('Wire a Switch', 'switch', 'Wire the wall switch that powers the door opener.', [['Lock out the power.', 'lock'], ['Test that it is dead.', 'meter'], ['Strip the wires.', 'stripper'], ['Bend a loop for the terminal.', 'pliers'], ['Screw the switch down.', 'driver']], ['hammer', 'conduit']),
        Lv('Install an Outlet', 'outlet', 'Install an outlet to power the exit control.', [['Lock out the power.', 'lock'], ['Test that it is dead.', 'meter'], ['Strip the wires.', 'stripper'], ['Mount the box.', 'jbox'], ['Fix the outlet.', 'driver'], ['Insulate any bare joint.', 'etape']], ['saw', 'clamp']),
        Lv('Wire a Room', 'room', 'Wire a whole room from the drawing to restore the exit.', [['Read the wiring plan.', 'plan'], ['Lay the conduit.', 'conduit'], ['Cut the cable.', 'cutter'], ['Strip the ends.', 'stripper'], ['Fix the connections.', 'driver'], ['Install the breaker.', 'breaker'], ['Test the circuit.', 'meter']], ['hammer', 'glue', 'saw'])] },
    proj: { n: 'Project Making', ic: '📋', L: [
        Lv('Read the Plan', 'door', 'The door code is hidden in a project plan.', [['Which document shows sizes and parts?', 'plan'], ['Measure to check it.', 'tape']], ['saw', 'glue']),
        Lv('Build a Toolbox', 'toolbox', 'Build a toolbox to carry the key.', [['Read the plan.', 'plan'], ['Measure the boards.', 'tape'], ['Mark the cuts.', 'pencil'], ['Cut the boards.', 'saw'], ['Nail them together.', 'hammer'], ['Sand the edges.', 'sand']], ['welder', 'meter']),
        Lv('Build a Birdhouse', 'bird', 'Build and paint a birdhouse that holds the exit key.', [['Read the plan.', 'plan'], ['Measure the pieces.', 'tape'], ['Cut the pieces.', 'saw'], ['Drill the entry hole.', 'drill'], ['Screw it together.', 'driver'], ['Paint it.', 'paint']], ['grinder', 'etape']),
        Lv('Build a Bookshelf', 'shelf', 'Build a straight bookshelf to reveal the hidden door.', [['Read the plan.', 'plan'], ['Measure the shelves.', 'tape'], ['Cut the boards.', 'saw'], ['Check the corners.', 'square'], ['Screw it together.', 'driver'], ['Check it is level.', 'level']], ['helmet', 'hammer']),
        Lv('Metal and Wood Gate', 'gate', 'Fabricate a gate that combines metal and wood.', [['Read the plan.', 'plan'], ['Measure everything.', 'tape'], ['Cut the wood slats.', 'saw'], ['Protect your eyes.', 'helmet'], ['Weld the frame.', 'welder'], ['Paint the gate.', 'paint']], ['meter', 'glue', 'ext']),
        Lv('Independent Project', 'table', 'Choose your own project, plan it and build it to reach the final exit.', [['Read the plan.', 'plan'], ['Cut the lumber.', 'saw'], ['Check the corners.', 'square'], ['Drill pilot holes.', 'drill'], ['Drive the screws.', 'driver'], ['Check it is level.', 'level'], ['Sand it smooth.', 'sand']], ['hammer', 'tape', 'clamp'])] }
};
ORDER.forEach((id, ci) => C[id].L.forEach((l, i) => l.t = (ci + 1) + '.' + (i + 1) + ' ' + l.t));

/* Level 4.6 is an independent project: the player chooses what to build. */
const CAP = [
    { name: 'Workbench', g: 'table', st: [['Read the plan.', 'plan'], ['Cut the lumber.', 'saw'], ['Check the corners.', 'square'], ['Drill pilot holes.', 'drill'], ['Drive the screws.', 'driver'], ['Check it is level.', 'level'], ['Sand it smooth.', 'sand']], x: ['hammer', 'tape', 'clamp'] },
    { name: 'Stool', g: 'chair', st: [['Read the plan.', 'plan'], ['Measure the legs.', 'tape'], ['Cut the pieces.', 'saw'], ['Drill pilot holes.', 'drill'], ['Drive the screws.', 'driver'], ['Sand it smooth.', 'sand']], x: ['hammer', 'paint'] },
    { name: 'Wall Shelf', g: 'shelf', st: [['Read the plan.', 'plan'], ['Measure the boards.', 'tape'], ['Cut the boards.', 'saw'], ['Check it is level.', 'level'], ['Screw it to the wall.', 'driver'], ['Paint it.', 'paint']], x: ['chisel', 'glue', 'hammer'] },
    { name: 'Toolbox', g: 'toolbox', st: [['Read the plan.', 'plan'], ['Measure the boards.', 'tape'], ['Mark the cuts.', 'pencil'], ['Cut the boards.', 'saw'], ['Nail them together.', 'hammer'], ['Sand the edges.', 'sand']], x: ['drill', 'level'] }
];
C.proj.L[5].cap = true;
const applyOpt = (L, i) => Object.assign(L, { g: CAP[i].g, st: CAP[i].st, x: CAP[i].x, s: 'You chose the ' + CAP[i].name + '. Plan it, gather your own tools and build it.', pick: i });

/* ---------- Laboratories ---------- */
const LAB = {
    wood: { name: 'Carpentry Laboratory', floor: '#f2c183', pat: 1, wall: '#fff0cf', blk: '#f2a65a', fc: ['#f29f5c', '#ffbe6b', '#e8895a', '#7fcf9a'] },
    weld: { name: 'Welding Laboratory', floor: '#cfdbe8', pat: 2, wall: '#ffe3cf', blk: '#9fb4cc', fc: ['#6fa8e8', '#8fc4f0', '#ff7b6b', '#ffc247'] },
    elec: { name: 'Electrical Installation Laboratory', floor: '#eef6fc', pat: 2, wall: '#d3efff', blk: '#ff5a5f', fc: ['#9fd0f5', '#7ab8f0', '#5fd0c4', '#ffd76a'] },
    proj: { name: 'Project Making Studio', floor: '#f5cb94', pat: 1, wall: '#e2f7e4', blk: '#ffc53d', fc: ['#ffab5e', '#78a9f5', '#4fcf95', '#ff7d7d'] }
};
/* Furniture: [width, height, depth, name] */
const FD = { cabinet: [.9, 1.9, .55, 'cabinet'], crate: [.9, .8, .9, 'crate'], locker: [.6, 1.9, .6, 'locker'], chest: [1.1, .6, .6, 'chest'], desk: [1.3, .85, .7, 'desk'], shelf: [1.4, 1.6, .45, 'shelf'], toolbox: [.8, .5, .45, 'toolbox'], drum: [.7, .95, .7, 'barrel'] };
const JUNK = ['old rags', 'sawdust', 'loose washers', 'a dusty manual', 'empty cans', 'a cobweb'];
const HUBDOORS = [2.2, 4.8, 13.2, 15.8];
const COACH = [
    "Welcome to the V.O.L.T.S. classroom! I'm Coach Volt.",
    'Walk with W A S D and look around with the mouse (click the game first) or the arrow keys.',
    'The four doors lead to laboratories. Start with Woodworking. Finish all 6 levels to unlock Welding, Electrical Installations and Project Making.',
    'In each lab, explore and search the furniture with E. Tools are hidden inside. Each tool card teaches you what it is for.',
    'Use the tools in the right order at the workbench or exit door to complete the mission and escape.',
    'Finish fast to earn stars: under 1:30 gives 3, 2:30 gives 2 and 3:30 gives 1. Spend them on a Hint (1) or a Reveal (5).',
    'First, a quick practice mission: search the green-labelled supply cabinet by the chalkboard for a tool, then bring it back to me. Good luck!'
];

/* ---------- Save data ---------- */
let V = { prog: { wood: 0, weld: 0, elec: 0, proj: 0 }, best: { wood: [], weld: [], elec: [], proj: [] }, stars: 0, xp: 0, tut: 0, ck: null, sfx: .6, mus: .35, on: true, met: false, found: [], sens: 40 };
try { Object.assign(V, JSON.parse(localStorage.getItem('volts3') || '{}')); } catch (err) { }
const save = () => { try { localStorage.setItem('volts3', JSON.stringify(V)); } catch (err) { } };
const unlocked = id => id === 'wood' || V.prog.wood >= 6;
const total = () => ORDER.reduce((s, id) => s + Math.min(6, V.prog[id]), 0);
const starsFor = t => t <= 90 ? 3 : t <= 150 ? 2 : t <= 210 ? 1 : 0;
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const lvl = () => Math.floor(V.xp / 100) + 1;
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuf = a => a.map(v => [rnd(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const ACH = [
    ['First Escape', 'Complete any level', () => total() >= 1],
    ['Woodworker', 'Finish all Woodworking levels', () => V.prog.wood >= 6],
    ['Safe Welder', 'Finish all Welding levels', () => V.prog.weld >= 6],
    ['Spark Safe', 'Finish all Electrical levels', () => V.prog.elec >= 6],
    ['Project Maker', 'Finish all Project Making levels', () => V.prog.proj >= 6],
    ['Master Learner', 'Complete all 24 levels', () => total() >= 24]
];
const earned = () => ACH.filter(a => a[2]()).map(a => a[0]);

/* ---------- Audio: soothing, synthesised, starts after a click ---------- */
let AC, MG, SG, MU, noteI = 0;

function ac() {
    if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        MG = AC.createGain();
        MG.connect(AC.destination);
        SG = AC.createGain();
        MU = AC.createGain();
        SG.connect(MG);
        MU.connect(MG);
        const dl = AC.createDelay(1), fb = AC.createGain();   // soft echo
        dl.delayTime.value = .55;
        fb.gain.value = .38;
        MU.connect(dl);
        dl.connect(fb);
        fb.connect(dl);
        dl.connect(MG);
        applyVol();
        setInterval(music, 600);
    }
    if (AC.state === 'suspended')
        AC.resume();
}

function applyVol() { if (SG) {
    SG.gain.value = V.sfx;
    MU.gain.value = V.on ? V.mus * 2 : 0;
} }

function tone(f, d, type = 'sine', v = .1, bus) {
    if (!AC)
        return;
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g);
    g.connect(bus || SG);
    o.start(t);
    o.stop(t + d);
}

function swell(f, d, v) {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 1.4);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g);
    g.connect(MU);
    o.start(t);
    o.stop(t + d);
}
const SFX = {
    pick: () => { tone(660, .1, 'triangle', .08); setTimeout(() => tone(990, .14, 'triangle', .08), 80); },
    good: () => { tone(523, .12, 'triangle', .1); setTimeout(() => tone(784, .2, 'triangle', .1), 100); },
    bad: () => tone(170, .25, 'triangle', .08),
    rustle: () => tone(110 + rnd() * 60, .08, 'sawtooth', .02),
    win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .35, 'triangle', .1), i * 130))
};
const CH = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]];
const BELL = [523.3, 587.3, 659.3, 784, 880, 1046.5];

/* Slow warm chords with soft bell notes. Plays everywhere except when paused. */

function music() {
    if (S === 'paused')
        return;
    const i = noteI++, c = CH[(i / 8 | 0) % 4];
    if (i % 8 === 0) {
        c.forEach(f => swell(f, 6, .045));
        swell(c[0] / 2, 6, .06);
    }
    if (rnd() < .55)
        tone(BELL[rnd() * BELL.length | 0], 2.2, 'sine', .05, MU);
}

/* ---------- 3D math ---------- */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

function persp(fy, a, n, f) {
    const t = 1 / Math.tan(fy / 2);
    return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
}

function look(e, f) {
    const s = norm(cross(f, [0, 1, 0])), u = cross(s, f);
    return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, e), -dot(u, e), dot(f, e), 1];
}

function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++)
        for (let r = 0; r < 4; r++)
            o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
}

function proj(x, y, z) {
    const m = VP, cx0 = m[0] * x + m[4] * y + m[8] * z + m[12], cy0 = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    return cw > .1 ? [(cx0 / cw * .5 + .5) * W, (1 - (cy0 / cw * .5 + .5)) * H, cw] : null;
}

/* ---------- WebGL: every object is a coloured, lit box ---------- */
const VS = 'attribute vec3 a_p,a_n;uniform mat4 u_vp;uniform vec3 u_pos,u_size;varying vec3 v_w,v_n;void main(){v_w=u_pos+a_p*u_size;v_n=a_n;gl_Position=u_vp*vec4(v_w,1.);}';
const FS = 'precision mediump float;varying vec3 v_w,v_n;uniform vec3 u_col,u_cam,u_pl[3],u_fog;uniform float u_emit,u_pat,u_a,u_hand;' +
    'void main(){vec3 c=u_col;' +
    'if(u_pat>.5&&v_n.y>.5){if(u_pat<1.5){float s=floor(v_w.z*1.6);c*=.92+.1*fract(s*.37);c*=1.-.25*smoothstep(.92,1.,fract(v_w.z*1.6));c*=1.-.2*smoothstep(.985,1.,fract(v_w.x*.35+s*.31));}' +
    'else{vec2 q=floor(v_w.xz);c*=mod(q.x+q.y,2.)<1.?1.:.9;vec2 f=fract(v_w.xz);c*=1.-.22*step(.94,max(f.x,f.y));}}' +
    'vec3 n=normalize(v_n);if(u_hand>.5){gl_FragColor=vec4(c*(.8+.14*n.y+.16*max(dot(n,normalize(vec3(-.3,.6,.7))),0.))+u_emit*mix(c,vec3(1.),.4),1.);return;}' +
    'float l=.68+.12*n.y+.16*max(dot(n,normalize(vec3(.4,.8,.3))),0.);' +
    'for(int i=0;i<3;i++){vec3 d=u_pl[i]-v_w;float k=1./(1.+.04*dot(d,d));l+=.2*k*max(dot(n,normalize(d)),0.)+.05*k;}' +
    'l*=mix(.88,1.,clamp(v_w.y/1.2,0.,1.));vec3 o=c*l*vec3(1.02,1.,.97)+u_emit*mix(c,vec3(1.),.4);' +
    'o=mix(o,u_fog,clamp((length(v_w-u_cam)-14.)/24.,0.,.55));gl_FragColor=vec4(o,u_a);}';
const U = {};

(function initGL() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, 'a_p');
    gl.bindAttribLocation(pr, 1, 'a_n');
    gl.linkProgram(pr);
    gl.useProgram(pr);
    ['vp', 'pos', 'size', 'col', 'emit', 'pat', 'a', 'cam', 'pl', 'fog', 'hand'].forEach(n => U[n] = gl.getUniformLocation(pr, 'u_' + n));
    const d = [];
    [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].forEach(n => {
        const t = Math.abs(n[1]) === 1 ? [1, 0, 0] : [0, 1, 0], b = cross(n, t);
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(q => {
            for (let i = 0; i < 3; i++)
                d.push(n[i] * .5 + t[i] * q[0] * .5 + b[i] * q[1] * .5);
            d.push(...n);
        });
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
})();

const hc = {};
const col = h => hc[h] || (hc[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
/* Adds a box to a list. (x, z) is the centre, y0 the bottom. */
const bx = (list, x, y0, z, sx, sy, sz, c, e = 0, p = 0, a = 1) => list.push({ x, y: y0 + sy / 2, z, sx, sy, sz, c: col(c), e, p, a });

function drawB(b, g) {
    gl.uniform3f(U.pos, b.x, b.y, b.z);
    gl.uniform3f(U.size, b.sx, b.sy, b.sz);
    gl.uniform3fv(U.col, b.c);
    gl.uniform1f(U.emit, b.e + g);
    gl.uniform1f(U.pat, b.p);
    gl.uniform1f(U.a, b.a);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
}

const needed = t => { const L = C[world.id].L[world.n]; return !bag.includes(t) && L.st.slice(world.step).some(s => s[1] === t); };

function render(w, e, f, tg) {
    VP = mul(persp(1.15, cv.width / cv.height, .1, 60), look(e, f));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(w.fog[0], w.fog[1], w.fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.uniformMatrix4fv(U.vp, false, VP);
    gl.uniform3fv(U.cam, e);
    gl.uniform3fv(U.fog, w.fog);
    gl.uniform3fv(U.pl, w.lights.flat());
    const pulse = .22 + .08 * Math.sin(now / 120);
    w.deco.forEach(b => drawB(b, 0));
    w.fur.forEach(fu => {
        const g = (tg && tg.f === fu ? pulse : 0) + (w.reveal && fu.tool && !fu.done && needed(fu.tool) ? .3 + .15 * Math.sin(now / 200) : 0);
        fu.boxes.forEach(b => drawB(b, g));
        if (fu.done)
            drawB(fu.mark, 0);
    });
    (w.dr || []).forEach(d => d.boxes.forEach(b => drawB(b, tg && tg.id === d.id ? pulse : 0)));
    (w.npcb || []).forEach(b => drawB(b, tg && tg.k === 'npc' ? pulse : 0));
    if (w.k === 'room')
        stBoxes(w).forEach(b => drawB(b, tg && tg.k === 'st' ? pulse : 0));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    w.fx.forEach(b => drawB(b, 0));
    gl.depthMask(true);
}

/* ---------- Tool weaponry: hold, switch and use your tools ---------- */
/* Each part: [x, y, z, width, height, depth, colour, glow, tilt]. The grip is at 0,0,0. */
const WD = '#e8a04c', ST = '#c9d6e2', DS = '#7d8da1', RD = '#ff5a5f', BL = '#3d9bff', YL = '#ffd23f', GR = '#3ecf8e', OR = '#ff8a3d', BK = '#46506b', WH = '#ffffff', PU = '#9b7bff';
const MODEL = {
    saw: [[0, 0, 0, .09, .14, .06, OR], [0, .13, 0, .13, .07, .05, OR], [-.02, .36, 0, .13, .4, .016, ST], [.055, .22, 0, .025, .06, .016, DS], [.055, .31, 0, .025, .05, .016, DS], [.055, .4, 0, .025, .05, .016, DS], [.055, .49, 0, .025, .05, .016, DS]],
    tape: [[0, .1, 0, .18, .18, .09, YL], [0, .1, .05, .09, .09, .015, BK], [.16, .04, 0, .15, .035, .05, WH], [.24, .04, 0, .02, .07, .06, RD]],
    hammer: [[0, .12, 0, .055, .38, .055, WD], [0, -.01, 0, .07, .13, .07, RD], [0, .34, 0, .09, .09, .2, DS], [0, .34, -.125, .1, .1, .06, ST], [0, .365, .13, .06, .04, .08, ST], [0, .32, .165, .05, .035, .05, ST]],
    pencil: [[0, .17, 0, .06, .4, .035, YL], [0, .39, 0, .045, .05, .028, WD], [0, .43, 0, .018, .035, .018, BK], [0, -.05, 0, .065, .05, .04, RD]],
    square: [[0, .02, 0, .07, .2, .07, WD], [0, .02, .037, .03, .03, .005, YL], [0, .26, 0, .02, .3, .08, ST], [.11, .1, 0, .22, .045, .05, ST]],
    clamp: [[0, .2, 0, .05, .42, .05, DS], [.09, .39, 0, .2, .05, .06, OR], [.09, .17, 0, .2, .05, .06, OR], [.16, .34, 0, .05, .05, .05, ST], [.16, .08, 0, .035, .14, .035, ST], [.16, 0, 0, .12, .035, .035, BK]],
    driver: [[0, .03, 0, .09, .2, .09, RD], [0, .03, 0, .095, .035, .095, YL], [0, .24, 0, .035, .24, .035, ST], [0, .38, 0, .05, .045, .018, DS]],
    drill: [[0, 0, .02, .08, .2, .09, BK], [0, -.11, .02, .12, .07, .13, YL], [0, .17, -.04, .14, .14, .26, YL], [0, .17, -.2, .09, .09, .07, BK], [0, .17, -.3, .025, .025, .14, ST], [0, .07, -.055, .03, .06, .03, RD]],
    sand: [[0, .12, 0, .24, .08, .16, '#d9a25f'], [0, .18, 0, .22, .05, .14, WD], [0, .075, 0, .23, .015, .15, '#b5773c']],
    glue: [[0, .09, 0, .15, .26, .1, WH], [0, .09, .052, .11, .12, .006, YL], [0, .26, 0, .07, .08, .07, OR], [0, .32, 0, .03, .06, .03, OR]],
    chisel: [[0, .02, 0, .08, .2, .07, WD], [0, .13, 0, .09, .04, .08, YL], [0, .25, 0, .045, .2, .03, ST], [0, .37, 0, .065, .06, .018, WH]],
    plane: [[0, .1, 0, .15, .08, .36, BL], [0, .19, .11, .06, .12, .06, WD], [0, .17, -.12, .07, .07, .07, WD], [0, .17, -.01, .1, .09, .025, ST, 0, .0]],
    level: [[0, .12, 0, .46, .09, .06, YL], [0, .12, .033, .11, .045, .008, WH], [0, .12, .04, .035, .028, .008, GR, .5], [-.17, .12, .033, .045, .045, .008, BK], [.17, .12, .033, .045, .045, .008, BK]],
    paint: [[0, .04, 0, .05, .24, .04, RD], [0, .19, 0, .14, .06, .06, ST], [0, .28, 0, .13, .12, .045, '#f3d29b'], [0, .355, 0, .13, .04, .045, BL]],
    helmet: [[0, .18, 0, .3, .32, .16, BL], [0, .2, .085, .19, .09, .015, BK], [-.04, .22, .095, .05, .02, .006, '#9fe8ff', .7], [0, .36, 0, .24, .06, .14, YL], [0, -.01, 0, .09, .08, .08, BK]],
    gloves: [[-.09, .14, 0, .14, .22, .07, '#f0a23c'], [-.09, .01, 0, .15, .07, .08, RD], [-.185, .13, 0, .05, .11, .05, '#f0a23c'], [.1, .18, -.03, .14, .22, .07, '#f0a23c'], [.1, .05, -.03, .15, .07, .08, RD]],
    apron: [[0, .1, 0, .3, .34, .03, '#c9824a'], [0, .32, 0, .18, .1, .03, '#c9824a'], [-.08, .41, 0, .025, .1, .025, BK], [.08, .41, 0, .025, .1, .025, BK], [0, .06, .02, .18, .1, .012, '#a8662f']],
    ext: [[0, .1, 0, .17, .36, .17, RD], [0, .31, 0, .08, .07, .08, DS], [0, .36, .02, .06, .035, .16, BK], [-.11, .27, -.02, .09, .035, .035, BK], [-.15, .2, -.02, .035, .16, .035, BK], [0, .12, .09, .11, .1, .006, WH]],
    grinder: [[0, .06, 0, .1, .28, .1, GR], [0, .23, 0, .13, .1, .13, DS], [0, .31, -.03, .28, .035, .28, ST], [0, .335, -.03, .08, .025, .08, OR], [-.12, .22, 0, .12, .045, .045, BK]],
    welder: [[0, .02, 0, .08, .2, .08, BK], [0, .14, 0, .1, .06, .1, OR], [0, .22, 0, .04, .12, .04, DS], [0, .37, 0, .018, .2, .018, ST], [0, .48, 0, .035, .035, .035, '#bff4ff', 1]],
    chip: [[0, .12, 0, .04, .38, .04, ST], [0, -.01, 0, .065, .13, .065, BL], [0, .33, 0, .07, .07, .16, DS], [0, .33, -.12, .04, .04, .09, ST], [0, .33, .11, .075, .02, .07, ST]],
    brush: [[0, .02, 0, .05, .2, .05, WD], [0, .2, 0, .06, .18, .05, WD], [0, .22, -.055, .055, .17, .06, DS], [0, .22, -.095, .045, .15, .02, ST]],
    meter: [[0, .13, 0, .22, .32, .08, YL], [0, .21, .043, .16, .1, .008, '#bdf5d0', .5], [0, .07, .045, .07, .07, .015, BK], [-.07, -.05, .02, .02, .1, .02, RD], [.07, -.05, .02, .02, .1, .02, BK]],
    lock: [[0, .1, 0, .18, .16, .07, RD], [-.055, .23, 0, .03, .11, .03, ST], [.055, .23, 0, .03, .11, .03, ST], [0, .285, 0, .14, .03, .03, ST], [.07, -.06, .02, .12, .18, .015, YL], [.07, -.06, .03, .08, .03, .006, BK]],
    igloves: [[-.09, .14, 0, .13, .22, .06, RD], [-.09, 0, 0, .14, .09, .07, YL], [-.18, .13, 0, .05, .11, .045, RD], [.1, .18, -.03, .13, .22, .06, RD], [.1, .04, -.03, .14, .09, .07, YL]],
    cutter: [[-.055, .03, 0, .045, .24, .05, RD, 0, -.22], [.055, .03, 0, .045, .24, .05, RD, 0, .22], [0, .17, 0, .09, .07, .045, DS], [-.027, .26, 0, .035, .13, .03, ST, 0, .18], [.027, .26, 0, .035, .13, .03, ST, 0, -.18]],
    stripper: [[-.065, .03, 0, .045, .24, .05, YL, 0, -.26], [.065, .03, 0, .045, .24, .05, YL, 0, .26], [0, .18, 0, .1, .08, .04, BK], [-.032, .28, 0, .045, .14, .025, DS], [.032, .28, 0, .045, .14, .025, DS], [0, .28, .016, .11, .02, .006, OR]],
    pliers: [[-.055, .03, 0, .045, .24, .05, BL, 0, -.22], [.055, .03, 0, .045, .24, .05, BL, 0, .22], [0, .17, 0, .09, .07, .05, DS], [-.025, .28, 0, .028, .17, .035, ST], [.025, .28, 0, .028, .17, .035, ST]],
    etape: [[0, .21, 0, .2, .055, .05, BK], [0, .05, 0, .2, .055, .05, BK], [-.075, .13, 0, .055, .12, .05, BK], [.075, .13, 0, .055, .12, .05, BK], [.13, .06, 0, .09, .045, .012, BK]],
    bulb: [[0, .02, 0, .08, .1, .08, DS], [0, .04, 0, .09, .015, .09, ST], [0, .16, 0, .17, .18, .17, '#ffe066', .3], [0, .27, 0, .11, .05, .11, '#fff09a', .3]],
    jbox: [[0, .11, 0, .25, .25, .1, '#9fd4ff'], [0, .11, .055, .19, .19, .012, BL], [-.07, .18, .065, .025, .025, .008, WH], [.07, .04, .065, .025, .025, .008, WH], [.15, .11, 0, .06, .07, .07, DS]],
    breaker: [[0, .13, 0, .15, .32, .1, WH], [0, .14, .055, .08, .14, .012, BK], [0, .18, .08, .06, .06, .05, GR], [0, .27, .053, .1, .025, .008, RD], [0, 0, .053, .1, .025, .008, BL]],
    conduit: [[0, .18, 0, .08, .52, .08, ST], [0, .01, 0, .1, .05, .1, BL], [0, .3, 0, .1, .05, .1, BL], [.07, .45, 0, .2, .08, .08, ST]],
    plan: [[0, .16, 0, .34, .27, .015, BL], [0, .16, .01, .27, .012, .004, WH], [-.05, .22, .01, .012, .12, .004, WH], [.06, .1, .01, .14, .012, .004, WH], [.08, .22, .01, .08, .06, .004, WH], [-.19, .16, 0, .045, .3, .045, WH], [.19, .16, 0, .045, .3, .045, WH]]
};
/* How each tool moves when used. */
const MOVE = { hammer: 'swing', chip: 'swing', chisel: 'swing', saw: 'slide', sand: 'slide', plane: 'slide', brush: 'slide', pencil: 'slide', paint: 'sweep', driver: 'twist', drill: 'buzz', grinder: 'buzz', welder: 'buzz', ext: 'buzz', cutter: 'snip', stripper: 'snip', pliers: 'snip', clamp: 'twist' };
/* Particles thrown out while a tool is used: [colour, start x, start y, start z] */
const FX = { welder: ['#ffe066', 0, .48, 0], grinder: ['#ffb02e', .1, .33, -.15], saw: ['#e8b56a', .07, .4, 0], drill: ['#e8b56a', 0, .17, -.36], sand: ['#e8b56a', 0, .07, 0], plane: ['#e8b56a', 0, .2, 0], ext: ['#ffffff', -.15, .12, -.04], paint: ['#3d9bff', 0, .38, 0] };

let held = true, useT = 0, drawT = 0, lastHeld = null, pick = 'hammer';
const heldTool = () => held && bag[bagSel] || null;

const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const rotX = a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
const rotY = a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
const rotZ = a => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const chain = (...m) => m.reduce(mul);

function drawPart(m, p) {
    gl.uniformMatrix4fv(U.vp, false, chain(m, trans(p[0], p[1], p[2]), rotZ(p[8] || 0)));
    drawB({ x: 0, y: 0, z: 0, sx: p[3], sy: p[4], sz: p[5], c: col(p[6]), e: p[7] || 0, p: 0, a: 1 }, 0);
}

/* Draws the held tool on top of the room, fixed to the camera. */
function drawHand() {
    const t = heldTool();
    if (!t)
        return;
    const asp = cv.width / cv.height, u = useT > 0 ? 1 - useT : 0, s = Math.sin(u * Math.PI), wave = Math.sin(u * Math.PI * 6) * s, mv = MOVE[t] || 'poke';
    let x = Math.min(.46, .26 * asp), y = -.3 - drawT * .5, z = -1, ax = -.15, ay = -.45, az = .22;
    if (world.moving) {
        x += Math.sin(world.p.bob * .5) * .018;
        y += Math.abs(Math.cos(world.p.bob * .5)) * .018;
    }
    else
        y += Math.sin(now / 600) * .006;
    if (useT > 0) {
        if (mv === 'swing') { ax += u < .3 ? u * 2.5 : .75 - Math.sin((u - .3) / .7 * Math.PI) * 2.2 - (u - .3) / .7 * .75; x -= s * .12; }
        else if (mv === 'slide') { z += wave * .16; y += wave * .05; x -= s * .12; }
        else if (mv === 'sweep') { az += wave * .6; x -= s * .15 + wave * .08; }
        else if (mv === 'twist') { ay += u * Math.PI * 4; y += s * .08; x -= s * .12; }
        else if (mv === 'buzz') { x += Math.sin(now / 11) * .008 * s - s * .14; y += Math.cos(now / 13) * .008 * s + s * .06; ax -= s * .35; }
        else if (mv === 'snip') { x -= s * .14; y += s * .08; az += Math.abs(wave) * .3; }
        else { x -= s * .14; y += s * .1; z -= s * .12; }
    }
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(U.hand, 1);
    const base = chain(persp(.9, asp, .05, 10), trans(x, y, z)), m = chain(base, rotY(ay), rotX(ax), rotZ(az));
    MODEL[t].forEach(p => drawPart(m, p));
    /* the hand and sleeve holding it */
    [[0, -.01, .005, .125, .1, .13, '#f4c29a'], [-.068, .02, .02, .04, .07, .06, '#f4c29a'], [.03, -.13, .08, .11, .17, .11, '#f4c29a'], [.07, -.3, .15, .16, .24, .16, OR]].forEach(p => drawPart(m, p));
    const f = FX[t];
    if (f && useT > 0 && u > .1)
        for (let i = 0; i < 14; i++) {
            const k = (u * 3 + i * .137) % 1, a = i * 2.4;
            drawPart(m, [f[1] + Math.cos(a) * k * .2 - (t === 'ext' ? k * .35 : 0), f[2] + Math.sin(a) * k * .16 - k * k * .1, f[3] - k * .12, .018 + (t === 'ext' ? k * .05 : 0), .018 + (t === 'ext' ? k * .05 : 0), .018, f[0], .8]);
        }
    gl.uniform1f(U.hand, 0);
}

function useTool() {
    const t = heldTool();
    if (S !== 'play' || !t || useT > 0 || world.srch)
        return;
    useT = 1;
    ac();
    const mv = MOVE[t];
    if (mv === 'swing') setTimeout(() => tone(150, .18, 'square', .12, SG), 200);
    else if (mv === 'buzz') for (let i = 0; i < 5; i++) setTimeout(() => tone(t === 'ext' ? 900 + rnd() * 500 : 110 + rnd() * 40, .1, t === 'ext' ? 'triangle' : 'sawtooth', .05, SG), i * 90);
    else if (mv === 'slide' || mv === 'sweep') for (let i = 0; i < 3; i++) setTimeout(() => SFX.rustle(), i * 190);
    else tone(620, .1, 'triangle', .09, SG);
}

function selectTool(i) {
    if (!bag.length)
        return;
    bagSel = (i + bag.length) % bag.length;
    held = true;
    useT = 0;
}

function updateHeld(dt) {
    const t = heldTool();
    if (t !== lastHeld) {
        lastHeld = t;
        drawT = 1;
        useT = 0;
    }
    drawT = Math.max(0, drawT - dt * 4);
    useT = Math.max(0, useT - dt / (MOVE[t] === 'buzz' ? .8 : .6));
}

function updateHeldBox() {
    const t = heldTool();
    $('held-box').classList.toggle('hidden', !bag.length);
    $('held-icon').textContent = t ? T[t][0] : '✋';
    $('held-name').textContent = t ? T[t][1] : 'Hands free';
    $('held-keys').textContent = t ? 'Click / F: use  •  Q or wheel: switch  •  X: put away' : 'Q, wheel or X: take out a tool';
}

/* ---------- Tool Armory: your tool collection ---------- */
function collect(id) {
    if (!V.found.includes(id))
        V.found.push(id);
}

/* Older save files have no collection yet, so add tools from finished work. */
function backfill() {
    ORDER.forEach(id => C[id].L.forEach((l, i) => { if (i < V.prog[id]) l.st.forEach(s => collect(s[1])); }));
    if (V.tut >= 2) collect('tape');
    if (V.ck) V.ck.bag.forEach(collect);
}

function renderArmory() {
    const ids = Object.keys(T);
    if (!V.found.includes(pick))
        pick = V.found[0] || null;
    $('arm-count').textContent = V.found.length + ' / ' + ids.length + ' TOOLS COLLECTED';
    $('arm-grid').innerHTML = ids.map(id => {
        const has = V.found.includes(id);
        return '<button data-a="' + id + '"' + (has ? '' : ' disabled') + (id === pick ? ' class="picked"' : '') + '><span>' + (has ? T[id][0] : '🔒') + '</span>' + (has ? T[id][1] : 'Not found') + '</button>';
    }).join('');
    $('arm-view').classList.toggle('hidden', !pick);
    $('arm-name').textContent = pick ? T[pick][1] : 'Your armory is empty';
    $('arm-desc').textContent = pick ? T[pick][2] : 'Search furniture inside the laboratories to collect tools.';
    $('arm-use').textContent = pick ? 'Used for: ' + T[pick][3] : '';
}

/* A slowly turning 3D model of the chosen tool. */
function drawPreview() {
    if (!pick || !$('armory-screen').classList.contains('active'))
        return;
    const size = Math.min(cv.width, cv.height, 440), parts = MODEL[pick];
    const mid = i => (Math.min(...parts.map(p => p[i] - p[i + 3] / 2)) + Math.max(...parts.map(p => p[i] + p[i + 3] / 2))) / 2;
    const span = Math.max(...[0, 1, 2].map(i => Math.max(...parts.map(p => p[i] + p[i + 3] / 2)) - Math.min(...parts.map(p => p[i] - p[i + 3] / 2))));
    gl.viewport(0, 0, size, size);
    gl.clearColor(.89, .96, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.uniform1f(U.hand, 1);
    const m = chain(persp(.7, 1, .05, 10), trans(0, 0, -span * 1.9 - .15), rotX(.3), rotY(now / 900), trans(-mid(0), -mid(1), -mid(2)));
    parts.forEach(p => drawPart(m, p));
    gl.uniform1f(U.hand, 0);
    $('arm-canvas').getContext('2d').drawImage(cv, 0, cv.height - size, size, size, 0, 0, 220, 220);
}

/* ---------- Building worlds ---------- */

function newW(k, Wd, Dp, wall, floor, pat, lights) {
    const w = { k, W: Wd, D: Dp, deco: [], fx: [], fur: [], solid: [], ints: [], lights, fog: col('#dff2ff'), p: { x: Wd / 2, z: Dp - 3, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0 } }, d = w.deco;
    bx(d, Wd / 2, -.2, Dp / 2, Wd, .2, Dp, floor, 0, pat);
    bx(d, Wd / 2, 0, -.1, Wd, 3.2, .2, wall);
    bx(d, Wd / 2, 0, Dp + .1, Wd, 3.2, .2, wall);
    bx(d, -.1, 0, Dp / 2, .2, 3.2, Dp, wall);
    bx(d, Wd + .1, 0, Dp / 2, .2, 3.2, Dp, wall);
    bx(d, Wd / 2, 3.2, Dp / 2, Wd, .2, Dp, '#ffffff', .22);
    bx(d, Wd / 2, 0, .06, Wd, .14, .12, '#ff9f68');
    bx(d, Wd / 2, 0, Dp - .06, Wd, .14, .12, '#ff9f68');
    bx(d, .06, 0, Dp / 2, .12, .14, Dp, '#ff9f68');
    bx(d, Wd - .06, 0, Dp / 2, .12, .14, Dp, '#ff9f68');
    lights.forEach(l => bx(d, l[0], 3.1, l[2], 1.4, .06, .5, '#fff3c8', .9));
    return w;
}
const sol = (w, x0, x1, z0, z1) => w.solid.push({ x0, x1, z0, z1 });
const ent = (w, o, x0, x1, y0, y1, z0, z1) => { w.ints.push({ ...o, x0, x1, y0, y1, z0, z1 }); };

function windows(w, xs) {
    xs.forEach(x => {
        bx(w.deco, x, 1.05, .1, 2.2, 1.4, .06, '#c9844a');
        bx(w.deco, x, 1.15, .14, 2, 1.2, .05, '#cfeaff', .85);
        bx(w.deco, x, 1.15, .17, .06, 1.2, .05, '#c9844a');
        bx(w.fx, x + .6, .02, 1.8, 2, .01, 2.6, '#fff2b0', .45, 0, .2);
    });
}

function person(list, x, z, shirt) {
    bx(list, x - .13, 0, z, .16, .8, .2, '#4f6fb5');
    bx(list, x + .13, 0, z, .16, .8, .2, '#4f6fb5');
    bx(list, x, .8, z, .5, .65, .28, shirt);
    bx(list, x - .34, .85, z, .12, .55, .16, shirt);
    bx(list, x + .34, .85, z, .12, .55, .16, shirt);
    bx(list, x, 1.47, z, .26, .27, .26, '#e0b08a');
    bx(list, x, 1.66, z, .29, .1, .29, '#6b3f24');
}

/* The warm classroom. */

function buildHub() {
    const w = newW('hub', 18, 12, '#ffeec9', '#f0b878', 1, [[4, 2.8, 4], [9, 2.8, 7], [14, 2.8, 4]]), d = w.deco;
    w.dr = [];
    bx(d, 9, .95, .09, 6.3, 1.8, .12, '#c9844a');
    bx(d, 9, 1.02, .13, 5.9, 1.65, .12, '#2fae83');
    bx(d, 9, .9, .2, 5.9, .06, .14, '#f2bd6e');
    bx(d, 8, .96, .22, .25, .04, .08, '#ffffff');
    bx(d, 9, 2.7, .08, .6, .6, .08, '#fff8e8');
    windows(w, []);
    [3, 6.5, 10].forEach(z => {
        bx(d, 17.88, 1, z, .06, 1.4, 2.2, '#c9844a');
        bx(d, 17.84, 1.1, z, .05, 1.2, 2, '#cfeaff', .85);
        bx(w.fx, 15.8, .02, z, 3.6, .01, 2, '#fff2b0', .45, 0, .2);
    });
    bx(w.fx, 9, .015, 6.5, 9, .01, 5.4, '#ff7d9c', 0, 0, .55);
    HUBDOORS.forEach((x, i) => {
        const id = ORDER[i], u = unlocked(id), acc = u ? ['#e09a55', '#ff7043', '#3d9bff', '#3ecf8e'][i] : '#b8c0cc', boxes = [];
        bx(boxes, x, 0, .15, 1.5, 2.4, .3, '#ffb547');
        bx(boxes, x, 0, .33, 1.2, 2.15, .1, acc);
        bx(boxes, x + .4, .95, .42, .1, .1, .06, u ? '#F9B642' : '#ff4040', u ? 0 : .8);
        w.dr.push({ id, boxes });
        ent(w, { k: 'door', id }, x - .75, x + .75, 0, 2.4, 0, .6);
        sol(w, x - .75, x + .75, 0, .6);
    });
    w.npcb = [];
    person(w.npcb, 9, 1.8, '#E24B16');
    ent(w, { k: 'npc' }, 8.6, 9.4, 0, 1.8, 1.5, 2.1);
    sol(w, 8.6, 9.4, 1.5, 2.1);
    [3.6, 7, 10.4, 13.8].forEach(x => [5.6, 7.6, 9.6].forEach(z => {
        bx(d, x, .72, z, 1.1, .06, .6, '#ffdc9c');
        [[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]].forEach(o => bx(d, x + o[0], 0, z + o[1], .06, .72, .06, '#8fa0b8'));
        bx(d, x, .43, z + .7, .46, .05, .46, '#35c3dd');
        bx(d, x, .45, z + .93, .46, .45, .05, '#35c3dd');
        [[-.2, .2], [.2, .2], [-.2, 1], [.2, 1]].forEach(o => bx(d, x + o[0], 0, z + o[1] - .05, .04, .43, .04, '#8fa0b8'));
        sol(w, x - .55, x + .55, z - .3, z + .3);
    }));
    [4, 8.5].forEach(z => {
        bx(d, .3, 0, z, .5, 2.3, 3, '#d98a4a');
        for (let r = 0; r < 4; r++) {
            bx(d, .3, .35 + r * .55, z, .52, .04, 3, '#eaa45c');
            for (let b = 0; b < 9; b++)
                bx(d, .56, .4 + r * .55, z - 1.3 + b * .3, .06, .42, .2, ['#ff7043', '#3d9bff', '#3ecf8e', '#F9B642', '#b57bff'][(b + r) % 5]);
        }
        sol(w, 0, .6, z - 1.5, z + 1.5);
    });
    [[1, 1.2], [17, 1.2], [1, 11], [17, 11], [17, 8.5]].forEach(o => {
        bx(d, o[0], 0, o[1], .5, .45, .5, '#ff8f6b');
        bx(d, o[0], .45, o[1], .7, .8, .7, '#3ecf8e');
        bx(d, o[0], 1.1, o[1], .5, .5, .5, '#6fe3a8');
        sol(w, o[0] - .35, o[0] + .35, o[1] - .35, o[1] + .35);
    });
    [[1.2, 1.9, '#F9B642'], [1.2, 5.5, '#3d9bff'], [16.6, 1.8, '#E24B16']].forEach(o => bx(d, o[0] < 2 ? .08 : 17.92, 1.3, o[1], .05, .9, .7, o[2]));
    const cab = addF(w, 'cabinet', 11.4, 1, 0, '#eaa45c');
    if (V.tut >= 2)
        cab.done = true;
    else
        cab.tool = 'tape';
    w.p.x = 9;
    w.p.z = 9.2;
    w.p.yaw = 0;
    return w;
}

/* Furniture that hides tools. Details are rotated to face a random side. */

function addF(w, k, x, z, face, color) {
    const dm = FD[k], sx = face > 1 ? dm[2] : dm[0], sz = face > 1 ? dm[0] : dm[2], o = [[0, 1], [0, -1], [1, 0], [-1, 0]][face], r = [[1, 0], [-1, 0], [0, -1], [0, 1]][face];
    const f = { k, x, z, tool: null, done: false, boxes: [], w: dm[0], d: dm[2], x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2, h: dm[1] };
    const part = (lx, y0, lz, a, b, c, cl, e = 0) => bx(f.boxes, x + r[0] * lx + o[0] * lz, y0, z + r[1] * lx + o[1] * lz, face > 1 ? c : a, b, face > 1 ? a : c, cl, e);
    const [W0, H0, D0] = dm, dk = '#9a5f38', gold = '#F9B642';
    part(0, 0, 0, W0, H0, D0, color);
    part(0, H0 - .04, 0, W0 + .04, .05, D0 + .04, '#ffffff', .0);
    f.boxes[f.boxes.length - 1].c = col('#fff0d0');
    if (k === 'cabinet' || k === 'locker') {
        part(0, .15, D0 / 2 + .01, .02, H0 - .3, .02, dk);
        part(-.1, H0 * .5, D0 / 2 + .02, .04, .14, .04, gold);
        part(.1, H0 * .5, D0 / 2 + .02, .04, .14, .04, gold);
        if (k === 'locker')
            for (let i = 0; i < 4; i++)
                part(0, H0 - .35 - i * .07, D0 / 2 + .01, W0 - .2, .03, .02, dk);
    }
    else if (k === 'crate' || k === 'drum') {
        part(0, H0 * .2, 0, W0 + .04, .08, D0 + .04, dk);
        part(0, H0 * .65, 0, W0 + .04, .08, D0 + .04, dk);
    }
    else if (k === 'chest') {
        part(0, H0 * .7, 0, W0 + .03, .04, D0 + .03, dk);
        part(0, H0 * .55, D0 / 2 + .02, .12, .14, .04, gold);
    }
    else if (k === 'desk') {
        part(0, H0 - .08, 0, W0 + .08, .08, D0 + .08, '#ffdc9c');
        part(-.3, .08, D0 / 2 + .01, .5, .3, .02, dk);
        part(.3, .08, D0 / 2 + .01, .5, .3, .02, dk);
        part(-.3, .2, D0 / 2 + .02, .08, .04, .03, gold);
        part(.3, .2, D0 / 2 + .02, .08, .04, .03, gold);
    }
    else if (k === 'shelf')
        for (let i = 1; i < 4; i++) {
            part(0, i * H0 / 4, D0 / 2 + .01, W0 - .06, .04, .02, '#fff0d0');
            part(-.3, i * H0 / 4 + .04, D0 / 2 + .02, .22, .22, .04, ['#ffc857', '#5aa9f0', '#ff7043'][i - 1]);
            part(.25, i * H0 / 4 + .04, D0 / 2 + .02, .3, .16, .04, ['#5aa9f0', '#3ecf8e', '#F9B642'][i - 1]);
        }
    else if (k === 'toolbox') {
        part(0, H0, 0, .4, .06, .06, '#4b5877');
        part(0, H0 * .55, D0 / 2 + .02, .1, .1, .03, gold);
    }
    f.mark = { x, y: f.h + .25, z, sx: .16, sy: .16, sz: .16, c: col('#4cd08a'), e: .9, p: 0, a: 1 };
    w.fur.push(f);
    sol(w, f.x0, f.x1, f.z0, f.z1);
    ent(w, { k: 'f', f }, f.x0, f.x1, 0, f.h, f.z0, f.z1);
    return f;
}

function bench(w, x, z, topC, bodyC) {
    bx(w.deco, x, .82, z, 2.4, .1, .9, topC);
    bx(w.deco, x, 0, z, 2.3, .82, .8, bodyC);
    sol(w, x - 1.2, x + 1.2, z - .45, z + .45);
}

/* Lab-specific decoration. */
const DEC = {
    wood: w => {
        const d = w.deco;
        bx(d, .08, .35, 6, .05, 1.8, 7, '#9fdcff');
        for (let i = 0; i < 14; i++)
            bx(d, .14, .6 + (i % 3) * .5, 1.6 + (i / 3 | 0) * 1.1, .04, .32, .12, ['#8fa0b8', '#e08a55', '#c8c8c8'][i % 3]);
        bench(w, 5, 11, '#ffd592', '#c9844a');
        bench(w, 9.5, 11, '#ffd592', '#c9844a');
        bx(d, 5.9, .95, 10.8, .22, .2, .26, '#7d8da6');
        for (let t = 0; t < 4; t++)
            for (let i = 0; i < 4; i++)
                bx(d, 12.4 + i * .0, .15 + t * .22, .55 + (i % 2) * .02, 4.4, .16, .2, ['#ffd592', '#f2bd6e', '#ffe0a8'][(t + i) % 3]);
        sol(w, 10.2, 14.6, .3, .85);
        for (let i = 0; i < 6; i++)
            bx(w.fx, 2 + rnd() * 11, .01, 2 + rnd() * 8, .9, .01, .6, '#fff0c8', 0, 0, .35);
    },
    weld: w => {
        const d = w.deco;
        [4, 8, 12].forEach(x => {
            bx(d, x - 1.3, 0, 11, .1, 2.2, 1.9, '#8fa0b8');
            bx(d, x + 1.3, 0, 11, .1, 2.2, 1.9, '#8fa0b8');
            bx(d, x, 0, 11.92, 2.6, 2.3, .1, '#ff9a3d');
            bx(d, x, .85, 11.2, 1.7, .1, .8, '#b3c4d8');
            bx(d, x, 0, 11.2, 1.6, .85, .7, '#8fa6c4');
            bx(d, x - .3, .95, 11.2, .08, .08, .08, '#ffb454', .9);
            bx(d, x + .3, .95, 11.4, .06, .06, .06, '#ffd37a', .9);
            sol(w, x - 1.3, x + 1.3, 10.2, 12);
        });
        [[.5, 2], [.5, 2.6], [.5, 3.2]].forEach((o, i) => {
            bx(d, o[0], 0, o[1], .34, 1.4, .34, i % 2 ? '#4db6e8' : '#ff6b6b');
            bx(d, o[0], 1.4, o[1], .2, .12, .2, '#4b5877');
        });
        sol(w, .3, .7, 1.8, 3.4);
        [3, 7, 11].forEach(x => bx(d, x, .9, .15, .22, .55, .2, '#ff5a5f'));
        for (let i = 0; i < 8; i++)
            bx(w.fx, 3.5 + i * 1.3, .01, 8.9, .6, .01, .35, i % 2 ? '#F9B642' : '#4b5877', 0, 0, .8);
        bx(d, 13.8, 0, 2.4, .8, .35, .5, '#7d8da6');
        bx(d, 13.8, .35, 2.4, 1.1, .15, .4, '#96a5bd');
        sol(w, 13.2, 14.5, 2.1, 2.7);
    },
    elec: w => {
        const d = w.deco;
        bx(d, .14, .7, 4, .22, 1.9, 2.4, '#b9d4ea');
        for (let r = 0; r < 4; r++)
            for (let c = 0; c < 6; c++)
                bx(d, .28, 1.0 + r * .38, 3.1 + c * .36, .06, .22, .2, '#4b5877', 0), bx(d, .32, 1.05 + r * .38, 3.1 + c * .36, .04, .1, .1, c % 2 ? '#4cd08a' : '#ff6b6b', .8);
        sol(w, 0, .5, 2.7, 5.4);
        [5.5, 10].forEach(x => {
            bench(w, x, 11, '#dfe6ea', '#6fb7e8');
            bx(d, x, .92, 11.2, 1.6, .08, .5, '#3ecf8e');
            for (let i = 0; i < 6; i++)
                bx(d, x - .65 + i * .26, 1, 11.2, .08, .06, .08, i % 2 ? '#ff6b6b' : '#4cd08a', .9);
        });
        [[13.6, 2.2], [14.9, 3.2]].forEach(o => {
            bx(d, o[0], 0, o[1], .9, .15, .9, '#ff9a3d');
            bx(d, o[0], .15, o[1], .35, .5, .35, '#4b5877');
            bx(d, o[0], .65, o[1], .9, .15, .9, '#ff9a3d');
            sol(w, o[0] - .45, o[0] + .45, o[1] - .45, o[1] + .45);
        });
        bx(d, 8, 2.85, 3, 14, .1, .1, '#cfd6dc');
        bx(d, 8, 2.85, 9, 14, .1, .1, '#cfd6dc');
    },
    proj: w => {
        const d = w.deco;
        bench(w, 5, 11, '#ffd592', '#7fa8d9');
        bench(w, 9.5, 11, '#dfe6ea', '#3ecf8e');
        bx(d, .08, .9, 6, .05, 1.6, 6, '#fff1cc');
        for (let i = 0; i < 6; i++)
            bx(d, .13, 1.1 + (i % 2) * .6, 1.2 + i * 1, .04, .45, .6, ['#ff7043', '#3d9bff', '#3ecf8e', '#F9B642', '#b57bff', '#e8e8e8'][i]);
        bx(d, 13, 0, .6, 3.4, 1.4, .8, '#e09a55');
        bx(d, 13, 1.4, .6, 3.5, .08, .9, '#ffd592');
        sol(w, 11.3, 14.7, .2, 1);
        bx(d, .5, 0, 2.5, .34, 1.4, .34, '#4db6e8');
        sol(w, .3, .7, 2.3, 2.7);
    }
};

/* Station: workbench for build missions, or the blocked door itself. */

const BLT = {
    ladder: [[-.25, 0, 0, .06, 1.5, .06, '#f2bd6e'], [.25, 0, 0, .06, 1.5, .06, '#f2bd6e'], [0, .3, 0, .5, .05, .05, '#ffd592'], [0, .65, 0, .5, .05, .05, '#ffd592'], [0, 1, 0, .5, .05, .05, '#ffd592']],
    chair: [[0, .4, 0, .5, .06, .5, '#f2bd6e'], [0, .46, -.22, .5, .5, .06, '#f2bd6e'], [-.2, 0, -.2, .06, .4, .06, '#eaa45c'], [.2, 0, -.2, .06, .4, .06, '#eaa45c'], [-.2, 0, .2, .06, .4, .06, '#eaa45c'], [.2, 0, .2, .06, .4, .06, '#eaa45c']],
    table: [[0, .5, 0, 1, .06, .6, '#eaa45c'], [-.45, 0, -.25, .06, .5, .06, '#d98a4a'], [.45, 0, -.25, .06, .5, .06, '#d98a4a'], [-.45, 0, .25, .06, .5, .06, '#d98a4a'], [.45, 0, .25, .06, .5, .06, '#d98a4a']],
    cabinet: [[0, 0, 0, .6, .9, .4, '#e09a55'], [0, .1, .21, .02, .7, .02, '#4b5877'], [-.08, .45, .22, .04, .1, .03, '#F9B642'], [.08, .45, .22, .04, .1, .03, '#F9B642']],
    hinge: [[0, 0, 0, .6, .6, .06, '#c2d1e0'], [0, .25, .05, .14, .14, .08, '#F9B642', .6]],
    lamp: [[0, 0, 0, .05, .5, .05, '#8fa0b8'], [0, .5, 0, .3, .25, .3, '#fff3a0', 1]],
    switch: [[0, 0, 0, .35, .5, .06, '#e8e8e8'], [0, .2, .05, .1, .2, .05, '#4cd08a', .7]],
    outlet: [[0, 0, 0, .4, .4, .06, '#e8e8e8'], [-.08, .15, .05, .04, .1, .03, '#4b5877'], [.08, .15, .05, .04, .1, .03, '#4b5877']],
    room: [[0, 0, 0, .9, .6, .6, '#fff0cc'], [0, .6, 0, 1, .06, .7, '#ff5a5f'], [0, .1, .31, .2, .3, .02, '#fff3a0', .8]],
    toolbox: [[0, 0, 0, .6, .3, .3, '#ff5a5f'], [0, .3, 0, .3, .05, .05, '#4b5877']],
    bird: [[0, 0, 0, .4, .4, .4, '#ffd592'], [0, .4, 0, .5, .06, .5, '#ff5a5f'], [0, .15, .21, .1, .1, .02, '#4b5877']],
    shelf: [[0, 0, 0, .7, .9, .3, '#e09a55'], [0, .3, .02, .66, .04, .28, '#ffd592'], [0, .6, .02, .66, .04, .28, '#ffd592'], [-.2, .34, .05, .15, .22, .1, '#5aa9f0'], [.15, .64, .05, .2, .2, .1, '#F9B642']],
    gate: [[-.4, 0, 0, .06, .9, .06, '#b3c4d8'], [.4, 0, 0, .06, .9, .06, '#b3c4d8'], [0, .84, 0, .86, .06, .06, '#b3c4d8'], [0, .4, 0, .86, .06, .06, '#b3c4d8'], [-.2, 0, 0, .05, .84, .05, '#f2bd6e'], [0, 0, 0, .05, .84, .05, '#f2bd6e'], [.2, 0, 0, .05, .84, .05, '#f2bd6e']],
    plank: [[0, 0, 0, 1.1, .06, .3, '#ffd592']]
};

function stBoxes(w) {
    const L = C[w.id].L[w.n], th = LAB[w.id], b = [], door = L.g === 'door';
    bx(b, 15.9, 0, 6, .25, 2.4, 1.6, '#ffb547');
    if (w.finished)
        bx(b, 15.92, 0, 6, .1, 2.15, 1.2, '#fff7d0', 1);
    else {
        bx(b, 15.82, 0, 6, .14, 2.15, 1.2, '#c9844a');
        if (door)
            for (let i = 0; i < 3; i++)
                bx(b, 15.68, .45 + i * .6, 6, .1, .18, 1.6, th.blk, w.id === 'elec' ? .6 : 0);
    }
    if (!door) {
        bx(b, 12.5, .85, 6, 2.1, .1, .9, '#ffd592');
        bx(b, 12.5, 0, 6, 2, .85, .8, '#c9844a');
        bx(b, 11.6, .95, 5.7, .2, .2, .25, '#7d8da6');
        if (w.finished)
            BLT[L.g].forEach(o => bx(b, 12.5 + o[0], .95 + o[1], 6 + o[2], o[3], o[4], o[5], o[6], o[7] || 0));
    }
    return b;
}

function buildLab(id, n, seed = rnd() * 1e9 | 0) {
    const rr = seeded(seed), L = C[id].L[n], th = LAB[id], door = L.g === 'door', ids = [...new Set([...L.st.map(s => s[1]), ...L.x])];
    const w = newW('room', 16, 12, th.wall, th.floor, th.pat, [[4, 2.8, 3], [8, 2.8, 9], [12, 2.8, 4]]);
    w.id = id;
    w.n = n;
    w.step = 0;
    w.finished = false;
    w.running = false;
    w.time = 0;
    w.reveal = false;
    w.srch = null;
    Object.assign(w, { seed, ftl: [], ft: 0, mis: 0, stepMiss: false });
    windows(w, [3, 8, 13]);
    bx(w.deco, 8, 2.2, .1, .5, .5, .06, '#fff8e8');
    DEC[id](w);
    w.p.x = 2;
    w.p.z = 6;
    w.p.yaw = Math.PI / 2;
    if (door)
        ent(w, { k: 'st' }, 15.5, 16, 0, 2.4, 5.2, 6.8);
    else {
        sol(w, 11.4, 13.6, 5.5, 6.5);
        ent(w, { k: 'st' }, 11.4, 13.6, 0, 1, 5.5, 6.5);
    }
    const tries = [];
    for (let i = 0; i < ids.length + 4; i++)
        for (let t = 0; t < 400; t++) {
            const kk = Object.keys(FD)[rr() * 8 | 0], m = Math.max(.5, .95 - t * .002), x = 3 + rr() * 9.3, z = 1.3 + rr() * 9.4, dm = FD[kk], r = Math.max(dm[0], dm[2]) / 2;
            if (!w.solid.some(s => x + r + m > s.x0 && x - r - m < s.x1 && z + r + m > s.z0 && z - r - m < s.z1) && Math.hypot(x - 2, z - 6) > 2) {
                const f = addF(w, kk, x, z, rr() * 4 | 0, th.fc[rr() * th.fc.length | 0]);
                bx(w.fx, x, .01, z, f.x1 - f.x0 + .4, .01, f.z1 - f.z0 + .4, '#5a6b8c', 0, 0, .16);
                tries.push(f);
                break;
            }
        }
    const order = tries.slice().sort(() => rr() - .5);
    ids.forEach((t, i) => { if (order[i]) order[i].tool = t; });
    return w;
}

function enterHub() {
    world = buildHub();
    bag = V.tut === 2 ? ['tape'] : [];
    bagSel = 0;
    closeUI();
}

function enterRoom(id, n, picked) {
    const L0 = C[id].L[n];
    if (L0.cap && !picked)
        return pickProject(id, n);
    V.ck = null;
    world = buildLab(id, n);
    bag = [];
    bagSel = 0;
    ac();
    const L = C[id].L[n], th = LAB[id];
    talk(['LEVEL ' + L.t, 'Welcome to the ' + th.name + '. ' + L.s, 'Mission: ' + mission(L) + '.', 'Look around, search the furniture with E, and use the tools in the right order at the ' + (L.g === 'door' ? 'blocked door' : 'workbench') + '.', 'Stars: under 1:30 = 3, under 2:30 = 2, under 3:30 = 1. The timer starts when you press GOT IT!'], 'MISSION BRIEFING', C[id].ic, () => { world.running = true; closeUI(); });
}

/* ---------- Screens ---------- */
const OVER_GAME = ['game', 'talk', 'tool', 'ask', 'quiz', 'comp', 'result', 'power', 'pause'];

function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => {
        if (s.id !== 'exit-screen')
            s.classList.toggle('active', s.id === name + '-screen');
    });
    $('game-screen').classList.toggle('hidden', !OVER_GAME.includes(name));
    if (name === 'menu')
        $('menu-stats').textContent = 'LEVEL ' + lvl() + '  |  ' + V.xp + ' XP  |  ' + total() + ' / 24 LEVELS  |  ' + V.stars + ' STARS',
        $('continue-btn').classList.toggle('hidden', !V.ck);
    if (name === 'progress')
        renderProgress();
    if (name === 'how')
        snapPics();
    if (name === 'armory')
        renderArmory();
}

function lock() { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (err) { } }
const openUI = name => { S = 'ui'; if (document.exitPointerLock) document.exitPointerLock(); showScreen(name); };
const closeUI = () => { S = 'play'; showScreen('game'); lock(); };
let talkL = [], talkI = 0, talkDone = null;

function talk(lines, who, face, done) {
    talkL = lines;
    talkI = 0;
    talkDone = done;
    $('talk-who').textContent = who;
    $('talk-face').textContent = face;
    renderTalk();
    openUI('talk');
}

function renderTalk() {
    $('talk-text').textContent = talkL[talkI];
    $('talk-prev').classList.toggle('hidden', talkI === 0);
    $('talk-next').textContent = talkI < talkL.length - 1 ? 'NEXT' : 'GOT IT!';
}

function toast(msg) { $('toast').textContent = msg; toastT = 2.5; }

/* ---------- Interaction ---------- */

function rayHit(b, o, d) {
    let t0 = 0, t1 = 99;
    for (const [mn, mx, oo, dd] of [[b.x0, b.x1, o[0], d[0]], [b.y0, b.y1, o[1], d[1]], [b.z0, b.z1, o[2], d[2]]]) {
        if (Math.abs(dd) < 1e-6) {
            if (oo < mn || oo > mx)
                return -1;
        }
        else {
            let a = (mn - oo) / dd, c = (mx - oo) / dd;
            if (a > c)
                [a, c] = [c, a];
            t0 = Math.max(t0, a);
            t1 = Math.min(t1, c);
            if (t0 > t1)
                return -1;
        }
    }
    return t0;
}

/* The thing the player is looking at, within reach. */

function target() {
    let best = null, bd = 3.2;
    world.ints.forEach(b => { const t = rayHit(b, eye, fwd); if (t >= 0 && t < bd) { bd = t; best = b; } });
    return best;
}

function act() {
    const t = world.tg;
    if (S !== 'play' || world.srch || !t)
        return;
    if (t.k === 'npc' && V.tut === 2)
        return coachDone();
    if (t.k === 'npc')
        talk(COACH, 'COACH VOLT', '🧑‍🏫', closeUI);
    else if (t.k === 'door')
        chooseComp(t.id);
    else if (t.k === 'st')
        ask();
    else if (t.f.done)
        toast('You already searched this ' + FD[t.f.k][3] + '.');
    else
        world.srch = { f: t.f, t: 0 };
}

function finishSearch() {
    const f = world.srch.f;
    world.srch = null;
    f.done = true;
    if (f.tool) {
        bag.push(f.tool);
        bagSel = bag.length - 1;
        held = true;
        collect(f.tool);
        save();
        if (world.k === 'hub') {
            V.tut = 2;
            save();
        }
        const it = T[f.tool];
        $('tool-icon').textContent = it[0];
        $('tool-name').textContent = it[1];
        $('tool-desc').textContent = it[2];
        $('tool-use').textContent = it[3];
        SFX.pick();
        openUI('tool');
    }
    else
        toast('Nothing useful here, just ' + JUNK[rnd() * JUNK.length | 0] + '.');
}

function coachDone() {
    talk(['Well done! You found the Tape Measure. A tape measure gives exact lengths before you cut.', 'Practice complete! You earned 1 star and 20 XP. Now choose a laboratory door. Woodworking comes first.'], 'COACH VOLT', '🧑‍🏫', () => { V.tut = 3; V.stars++; V.xp += 20; bag = []; save(); closeUI(); });
}

function pickProject(id, n) {
    $('comp-title').textContent = '📋 INDEPENDENT PROJECT';
    $('comp-sub').textContent = 'CHOOSE YOUR PROJECT';
    $('comp-msg').textContent = 'You decide what to build. Plan it, find your own tools in the lab and build it. You are scored on planning, accuracy, knowledge and speed.';
    $('comp-levels').innerHTML = CAP.map((o, i) => '<button data-p="' + i + '"><span>' + G[o.g][0] + '</span>' + o.name + '</button>').join('');
    openUI('comp');
}

function chooseComp(id) {
    const c = C[id];
    $('comp-title').textContent = c.ic + ' ' + c.n.toUpperCase();
    if (!unlocked(id)) {
        $('comp-sub').textContent = 'LOCKED';
        $('comp-msg').textContent = 'Complete all 6 Woodworking levels to unlock this laboratory.';
        $('comp-levels').innerHTML = '';
    }
    else {
        $('comp-sub').textContent = LAB[id].name.toUpperCase();
        $('comp-msg').textContent = 'Levels go from basic to advanced and unlock one after another.';
        $('comp-levels').innerHTML = c.L.map((l, i) => '<button data-id="' + id + '" data-l="' + i + '"' + (i > V.prog[id] ? ' disabled' : '') + '><span>' +
            (i < V.prog[id] ? '✅' : i > V.prog[id] ? '🔒' : '▶️') + '</span>' + l.t + (i < V.prog[id] ? '<small>' + starTxt(V.best[id][i] || 0) + '</small>' : '') + '</button>').join('');
    }
    openUI('comp');
}

/* Knowledge challenge: choose the right tool for each step, in order. */

function ask(ok) {
    const L = C[world.id].L[world.n], s = L.st[world.step], mine = [...new Set(bag)];
    $('ask-step').textContent = 'STEP ' + (world.step + 1) + ' OF ' + L.st.length + '  |  ' + G[L.g][1].toUpperCase();
    $('ask-q').textContent = s[0];
    $('ask-fb').className = ok ? 'feedback good' : 'feedback';
    $('ask-fb').textContent = ok || (mine.length ? 'Choose a tool from your bag.' : 'Your bag is empty. Search the furniture first!');
    $('ask-opts').innerHTML = mine.map(id => '<button data-t="' + id + '"><span>' + T[id][0] + '</span>' + T[id][1] + '</button>').join('');
    openUI('ask');
}

function answer(id) {
    const L = C[world.id].L[world.n], s = L.st[world.step];
    if (id !== s[1]) {
        world.mis++;
        world.stepMiss = true;
        $('ask-fb').className = 'feedback bad';
        $('ask-fb').textContent = 'Not this step. The ' + T[id][1] + ' is used for: ' + T[id][3];
        SFX.bad();
        return;
    }
    SFX.good();
    selectTool(bag.indexOf(id));
    world.ftl.push(!world.stepMiss);
    if (!world.stepMiss)
        world.ft++;
    world.stepMiss = false;
    world.step++;
    if (world.step >= L.st.length) {
        world.running = false;
        startChallenge();
    }
    else
        ask('Correct! ' + T[id][1] + ': ' + T[id][3]);
}

/* ---------- Knowledge challenge: questions and an ordering puzzle ---------- */

function mcq(t, type) {
    const it = T[t], pick = (f, why) => {
        const seen = new Set([f(t)]), out = [{ t: f(t), ok: true }];
        shuf(Object.keys(T)).forEach(o => { if (out.length < 4 && !seen.has(f(o))) { seen.add(f(o)); out.push({ t: f(o), ok: false, why: why(o) }); } });
        return shuf(out);
    };
    return type ? { q: 'Which tool matches this description: ' + it[2], opts: pick(x => T[x][1], o => 'That is the ' + T[o][1] + ': ' + T[o][2]), expl: it[1] + ' - ' + it[2] + ' Used for: ' + it[3] }
        : { q: 'What is the ' + it[1] + ' commonly used for?', opts: pick(x => T[x][3], o => 'That is what the ' + T[o][1] + ' is used for.'), expl: it[1] + ' - ' + it[3] };
}

function startChallenge() {
    const L = C[world.id].L[world.n], ts = shuf([...new Set(L.st.map(s => s[1]))]), n = Math.max(2, Math.min(3, ts.length)), qs = [];
    for (let i = 0; i < n; i++)
        qs.push(mcq(ts[i % ts.length], i % 2));
    if (L.st.length >= 3)
        qs.push({ puz: true, items: shuf(L.st.map((s, i) => ({ t: s[0], i }))), next: 0 });
    world.qz = { qs, i: 0, right: 0, tot: qs.length };
    renderQ();
    openUI('quiz');
}

function renderPuz() {
    const q = world.qz.qs[world.qz.i];
    $('quiz-opts').innerHTML = q.items.map(it => '<button data-p="' + it.i + '"' + (it.i < q.next ? ' disabled' : '') + '>' + (it.i < q.next ? (it.i + 1) + '. ' : '') + it.t + '</button>').join('');
}

function renderQ() {
    const z = world.qz, q = z.qs[z.i];
    $('quiz-step').textContent = 'KNOWLEDGE CHALLENGE  |  QUESTION ' + (z.i + 1) + ' OF ' + z.tot;
    $('quiz-next').classList.add('hidden');
    $('quiz-fb').className = 'feedback';
    $('quiz-fb').textContent = '';
    if (q.puz) {
        $('quiz-q').textContent = 'PUZZLE: Tap the steps of this job in the correct order, first to last.';
        renderPuz();
    }
    else {
        $('quiz-q').textContent = q.q;
        $('quiz-opts').innerHTML = q.opts.map((o, i) => '<button data-o="' + i + '">' + o.t + '</button>').join('');
    }
}

function showNext() {
    const z = world.qz;
    $('quiz-next').textContent = z.i >= z.tot - 1 ? 'SEE RESULTS' : 'NEXT QUESTION';
    $('quiz-next').classList.remove('hidden');
}

function answerQ(b) {
    const z = world.qz, q = z.qs[z.i], fb = $('quiz-fb');
    if (b.dataset.p !== undefined) {
        if (+b.dataset.p === q.next) {
            q.next++;
            SFX.pick();
            renderPuz();
            fb.className = 'feedback good';
            fb.textContent = 'Correct so far!';
            if (q.next >= q.items.length) {
                if (!q.missed)
                    z.right++;
                fb.textContent = q.missed ? 'Done! You found the right order in the end.' : 'Perfect! That is the correct procedure.';
                showNext();
            }
        }
        else {
            q.missed = true;
            SFX.bad();
            fb.className = 'feedback bad';
            fb.textContent = 'Not yet. Think about what must happen before this step.';
        }
        return;
    }
    const o = q.opts[+b.dataset.o];
    if (o.ok) {
        if (!q.missed)
            z.right++;
        SFX.good();
        b.classList.add('ok');
        document.querySelectorAll('#quiz-opts button').forEach(x => { x.disabled = true; });
        fb.className = 'feedback good';
        fb.textContent = 'Correct! ' + q.expl;
        showNext();
    }
    else {
        q.missed = true;
        SFX.bad();
        b.classList.add('bad');
        b.disabled = true;
        fb.className = 'feedback bad';
        fb.textContent = 'Not quite. ' + o.why + ' Try again.';
    }
}

/* Assessment: accuracy, knowledge score, XP, stars, achievements and (for the project) a rubric. */

function win() {
    const id = world.id, n = world.n, L = C[id].L[n], first = V.prog[id] <= n, before = earned(), t = world.time, s = starsFor(t), prev = V.best[id][n] || 0, gain = Math.max(0, s - prev), z = world.qz || { right: 0, tot: 0 };
    const steps = L.st.length, ft = world.ft, acc = Math.round(ft / steps * 100), qacc = z.tot ? Math.round(z.right / z.tot * 100) : 100;
    const xpGain = ft * 10 + (steps - ft) * 5 + z.right * 15 + 30, lvBefore = lvl(), avg = (acc + qacc) / 2;
    world.finished = true;
    world.running = false;
    V.ck = null;
    if (first)
        V.prog[id] = n + 1;
    V.best[id][n] = Math.max(prev, s);
    V.stars += gain;
    V.xp += xpGain;
    save();
    const fresh = earned().filter(a => !before.includes(a));
    let html = '<p>Time: ' + fmt(t) + '  |  ' + (s ? s + ' star' + (s > 1 ? 's' : '') + ' earned' : 'No stars this time. You still passed!') + '  |  Stars banked: +' + gain + '</p>' +
        '<p>Procedure: ' + ft + ' / ' + steps + ' steps right on the first try (' + acc + '%)  |  Mistakes: ' + world.mis + '</p>' +
        '<p>Knowledge challenge: ' + z.right + ' / ' + z.tot + ' correct on the first try (' + qacc + '%)</p>' +
        '<p>Assessment: <b>' + (avg >= 90 ? 'Excellent' : avg >= 70 ? 'Good' : 'Keep practicing') + '</b></p>' +
        '<p>XP +' + xpGain + '  |  Total ' + V.xp + ' XP  |  Level ' + lvl() + '</p>';
    if (L.cap) {
        const sc = [['Planning', world.ftl[0] ? 25 : 12], ['Accuracy', Math.round(25 * ft / steps)], ['Knowledge', Math.round(25 * z.right / Math.max(1, z.tot))], ['Speed', Math.round(25 * s / 3)]], tot = sc.reduce((a, b) => a + b[1], 0);
        html += '<p class="subtitle">PROJECT SCORE: ' + tot + ' / 100 (' + (tot >= 90 ? 'A' : tot >= 75 ? 'B' : tot >= 60 ? 'C' : 'D') + ')</p><p>' + sc.map(x => x[0] + ' ' + x[1] + '/25').join('  |  ') + '</p>';
    }
    if (lvl() > lvBefore)
        html += '<p class="subtitle">LEVEL UP! YOU ARE NOW LEVEL ' + lvl() + '</p>';
    if (id === 'wood' && V.prog.wood >= 6 && first)
        html += '<p class="subtitle">UNLOCKED: WELDING, ELECTRICAL INSTALLATIONS AND PROJECT MAKING!</p>';
    fresh.forEach(a => html += '<p class="subtitle">ACHIEVEMENT: ' + a.toUpperCase() + '</p>');
    $('res-title').textContent = L.t + ' - ' + G[L.g][1] + ' complete';
    $('res-stars').textContent = starTxt(s);
    $('res-text').innerHTML = html;
    $('res-next').classList.toggle('hidden', n >= 5);
    $('res-next').onclick = () => enterRoom(id, n + 1);
    SFX.win();
    openUI('result');
}

/* Save and continue: a level in progress can be stopped and restored later. */

function checkpoint() {
    if (!world || world.k !== 'room' || world.finished)
        return false;
    V.ck = { id: world.id, n: world.n, seed: world.seed, step: world.step, time: world.time, bag: bag.slice(), done: world.fur.map(f => f.done ? 1 : 0), reveal: world.reveal, pick: C[world.id].L[world.n].pick, mis: world.mis, ftl: world.ftl, ft: world.ft };
    save();
    return true;
}

function continueGame() {
    const k = V.ck;
    if (!k)
        return;
    ac();
    if (k.pick !== undefined)
        applyOpt(C[k.id].L[k.n], k.pick);
    world = buildLab(k.id, k.n, k.seed);
    Object.assign(world, { step: k.step, time: k.time, reveal: k.reveal, mis: k.mis, ftl: k.ftl, ft: k.ft, running: true });
    k.done.forEach((d, i) => { if (d) world.fur[i].done = true; });
    bag = k.bag.slice();
    bagSel = 0;
    closeUI();
    if (world.step >= C[k.id].L[k.n].st.length)
        startChallenge();
}

/* ---------- Power-ups ---------- */

function renderPower() {
    $('power-bal').textContent = V.stars;
    $('hint-btn').disabled = V.stars < 1;
    $('reveal-btn').disabled = V.stars < 5 && !world.reveal;
}

function buyHint() {
    if (V.stars < 1)
        return;
    const L = C[world.id].L[world.n], s = L.st[Math.min(world.step, L.st.length - 1)], t = s[1];
    V.stars--;
    save();
    let msg;
    if (bag.includes(t))
        msg = 'Hint: you already carry the ' + T[t][1] + '. Use it at the ' + (L.g === 'door' ? 'blocked door' : 'workbench') + '.';
    else {
        const f = world.fur.find(f => f.tool === t && !f.done);
        msg = 'Hint: the next tool is the ' + T[t][1] + '. Search a ' + FD[f.k][3] + ' in the ' + (f.z < 4 ? 'north' : f.z > 8 ? 'south' : 'middle') + (f.x < 6 ? ' west' : f.x > 10 ? ' east' : ' center') + ' of the lab.';
    }
    $('power-msg').textContent = msg;
    renderPower();
}

function buyReveal() {
    if (!world.reveal) {
        if (V.stars < 5)
            return;
        V.stars -= 5;
        world.reveal = true;
        save();
    }
    const L = C[world.id].L[world.n];
    $('power-msg').textContent = 'Revealed! Furniture hiding tools you still need now glows gold. Follow the steps in order:';
    $('power-info').innerHTML = L.st.map((s, i) => '<p>' + (i + 1) + '. ' + s[0] + ' &rarr; ' + T[s[1]][0] + ' <b>' + T[s[1]][1] + '</b>' + (i < world.step ? ' &#10003;' : '') + '</p>').join('');
    renderPower();
}

function toMenu() {
    checkpoint();
    save();
    S = 'menu';
    world = null;
    oc.clearRect(0, 0, W, H);
    showScreen('menu');
}

function togglePause() {
    if (S === 'play') {
        S = 'paused';
        if (document.exitPointerLock) document.exitPointerLock();
        showScreen('pause');
    }
    else if (S === 'paused') {
        S = 'play';
        showScreen('game');
        lock();
    }
}

/* ---------- HUD, overlay, minimap ---------- */

function labelsOf(w) {
    if (w.k === 'hub')
        return [...(V.tut === 1 ? [['SUPPLY CABINET', 11.4, 2.2, 1, '#4cd08a']] : []), ['WELCOME TO THE V.O.L.T.S. CLASSROOM', 9, 2.75, .2, '#F9B642'], ['COACH VOLT', 9, 2.05, 1.8, '#ffffff'],
            ...HUBDOORS.map((x, i) => [(unlocked(ORDER[i]) ? '' : '🔒 ') + C[ORDER[i]].n.toUpperCase(), x, 2.65, .4, unlocked(ORDER[i]) ? '#ffd23f' : '#cfd6e0'])];
    const door = C[w.id].L[w.n].g === 'door';
    return door ? [['EXIT DOOR', 15.7, 2.65, 6, '#F9B642']] : [['WORKBENCH', 12.5, 1.9, 6, '#F9B642'], ['EXIT', 15.7, 2.65, 6, w.finished ? '#4cd08a' : '#cfd6e0']];
}

function drawOverlay() {
    oc.clearRect(0, 0, W, H);
    if (!world)
        return;
    const d = W / innerWidth;
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    oc.font = 'bold ' + 13 * d + 'px Arial';
    labelsOf(world).forEach(l => {
        const p = proj(l[1], l[2], l[3]);
        if (!p || p[2] > 18)
            return;
        const tw = oc.measureText(l[0]).width + 14 * d;
        oc.fillStyle = l[4];
        oc.strokeStyle = '#ffffff';
        oc.lineWidth = 2 * d;
        oc.beginPath();
        if (oc.roundRect) oc.roundRect(p[0] - tw / 2, p[1] - 11 * d, tw, 22 * d, 11 * d);
        else oc.rect(p[0] - tw / 2, p[1] - 11 * d, tw, 22 * d);
        oc.fill();
        oc.stroke();
        oc.fillStyle = '#1f2d4d';
        oc.fillText(l[0], p[0], p[1]);
    });
    if (S !== 'play')
        return;
    const cx0 = W / 2, cy0 = H / 2;
    oc.strokeStyle = world.tg ? '#ff6b2c' : 'rgba(31,45,77,.75)';
    oc.lineWidth = 2 * d;
    oc.beginPath();
    oc.arc(cx0, cy0, (world.tg ? 9 : 4) * d, 0, 7);
    oc.stroke();
    if (world.srch) {
        oc.strokeStyle = '#ff6b2c';
        oc.lineWidth = 5 * d;
        oc.beginPath();
        oc.arc(cx0, cy0, 18 * d, -1.57, -1.57 + 6.283 * world.srch.t);
        oc.stroke();
    }
}

function drawMini() {
    const w = world, kx = 160 / w.W, kz = 100 / w.D;
    mc.fillStyle = w.k === 'hub' ? '#fff0cf' : '#e8f6ff';
    mc.fillRect(0, 0, 160, 100);
    w.ints.forEach(b => {
        mc.fillStyle = b.k === 'f' ? (b.f.done ? '#2fbf71' : '#e8934a') : b.k === 'st' ? '#ffc11f' : b.k === 'door' ? '#2f86eb' : '#8b5cf6';
        mc.fillRect(b.x0 * kx, b.z0 * kz, Math.max(3, (b.x1 - b.x0) * kx), Math.max(3, (b.z1 - b.z0) * kz));
    });
    const p = w.p;
    mc.fillStyle = '#ff4d4d';
    mc.beginPath();
    mc.arc(p.x * kx, p.z * kz, 4, 0, 7);
    mc.fill();
    mc.strokeStyle = '#1f2d4d';
    mc.beginPath();
    mc.moveTo(p.x * kx, p.z * kz);
    mc.lineTo(p.x * kx + Math.sin(p.yaw) * 12, p.z * kz - Math.cos(p.yaw) * 12);
    mc.stroke();
}

function updateHud() {
    $('hud-xp').textContent = V.stars;
    $('hud-lv').textContent = 'Lv ' + lvl() + '  ' + (V.xp % 100) + '/100';
    $('bag-slots').innerHTML = bag.map((id, i) => '<div class="slot' + (i === bagSel ? ' selected' : '') + '" data-i="' + i + '"><i>' + (i + 1) + '</i>' + T[id][0] + '</div>').join('');
    $('bag-details').classList.toggle('open', bagOpen);
    const it = bag[bagSel] && T[bag[bagSel]], t = world.tg;
    $('bag-desc').textContent = it ? it[1] + ': ' + it[2] + ' Used for: ' + it[3] : 'Your bag is empty. Search furniture to find tools.';
    let hint = '';
    if (world.k === 'hub') {
        $('hud-comp').textContent = 'CLASSROOM';
        $('hud-level').textContent = '-';
        $('hud-time').textContent = '-';
        $('mission-goal').textContent = ['Talk to Coach Volt', 'Practice: find a tool', 'Practice: show Coach Volt', 'Pick a laboratory'][Math.min(V.tut, 3)];
        $('mission-steps').textContent = ['Press E on Coach Volt.', 'Search the green-labelled supply cabinet by the chalkboard.', 'Walk back to Coach Volt and press E.', 'Woodworking comes first.'][Math.min(V.tut, 3)];
        hint = t ? (t.k === 'npc' ? 'Press E to talk to Coach Volt' : t.k === 'f' ? (t.f.done ? 'Already searched' : 'Press E to search the supply cabinet') : 'Press E: ' + C[t.id].n + (unlocked(t.id) ? '' : ' (locked)')) : '';
    }
    else {
        const L = C[world.id].L[world.n], n = world.fur.length, found = world.fur.filter(f => f.done).length;
        $('hud-comp').textContent = C[world.id].n.toUpperCase();
        $('hud-level').textContent = L.t.slice(0, 3);
        $('hud-time').textContent = fmt(world.time) + ' ' + starTxt(starsFor(world.time));
        $('mission-goal').textContent = mission(L);
        const cur = world.step, ob = L.st.slice(0, cur).map(s => '✓ ' + s[0]);
        if (cur < L.st.length)
            ob.push('▶ ' + L.st[cur][0]);
        if (L.st.length - cur > 1)
            ob.push('… ' + (L.st.length - cur - 1) + ' more step' + (L.st.length - cur > 2 ? 's' : ''));
        $('mission-steps').innerHTML = ob.join('<br>') + '<br>Searched: ' + found + ' / ' + n;
        hint = t ? (t.k === 'st' ? 'Press E to use the ' + (L.g === 'door' ? 'door' : 'workbench') : t.f.done ? 'Already searched' : 'Press E to search the ' + FD[t.f.k][3]) : '';
    }
    updateHeldBox();
    $('hint').textContent = hint || (locked ? '' : 'Click the game to look with the mouse, or use the arrow keys');
}

function renderProgress() {
    $('prog-xp').textContent = 'Player level ' + lvl() + '  |  ' + V.xp + ' XP  |  Stars banked: ' + V.stars + '  |  Levels complete: ' + total() + ' / 24';
    $('prog-list').innerHTML = ORDER.map(id => '<div class="row' + (unlocked(id) ? '' : ' off') + '"><span>' + C[id].ic + '</span><b>' + C[id].n + '</b><div class="bar"><div style="width:' +
        Math.min(6, V.prog[id]) / 6 * 100 + '%"></div></div><small>' + (unlocked(id) ? Math.min(6, V.prog[id]) + ' / 6' : 'LOCKED') + '</small></div><p class="chk">' +
        C[id].L.map((l, i) => (i < V.prog[id] ? '☑ ' : '☐ ') + l.t.slice(0, 3) + (i < V.prog[id] ? ' ' + starTxt(V.best[id][i] || 0) : '')).join('&nbsp;&nbsp; ') + '</p>').join('');
    const got = earned();
    $('ach-list').innerHTML = ACH.map(a => '<div class="row' + (got.includes(a[0]) ? ' got' : ' off') + '"><span>' + (got.includes(a[0]) ? '🏅' : '🔒') + '</span><b>' + a[0] + '</b><small>' + a[1] + '</small></div>').join('');
}

/* The how-to pictures are real frames of the 3D game. */

function snapPics() {
    const hub = buildHub(), lab = buildLab('wood', 2), lab2 = buildLab('wood', 2), sw = Math.min(cv.width, cv.height * 1.6), sh = sw / 1.6;
    lab2.p.x = 10;
    [[hub, [9, 1.65, 9.2], [0, -.02, -1]], [lab, [2, 1.65, 6], [1, -.1, 0]], [lab2, [10, 1.65, 6], [1, -.15, 0]]].forEach(([w, e, f], i) => {
        render(w, e, norm(f), null);
        const g = $('pic' + (i + 1)).getContext('2d');
        g.drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, 0, 0, 320, 200);
    });
}

/* ---------- Loop, input, setup ---------- */

function resize() {
    const d = devicePixelRatio || 1;
    W = cv.width = ov.width = Math.floor(innerWidth * d);
    H = cv.height = ov.height = Math.floor(innerHeight * d);
}
let last = performance.now();

function blocked(x, z) { const r = .3; return world.solid.some(s => x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r); }

function update(dt) {
    const w = world, p = w.p;
    if (S === 'play') {
        const turn = (.5 + V.sens / 80) * dt;
        if (K.ArrowLeft) p.yaw -= 1.3 * turn;
        if (K.ArrowRight) p.yaw += 1.3 * turn;
        if (K.ArrowUp) p.pitch = Math.min(1.2, p.pitch + turn);
        if (K.ArrowDown) p.pitch = Math.max(-1.2, p.pitch - turn);
        const mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), mz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), n = Math.hypot(mx, mz) || 1, sp = 3.4, k = Math.min(1, dt * 10);
        const fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = Math.sin(p.yaw);
        p.vx += ((fx * mz + rx * mx) / n * sp - p.vx) * k;
        p.vz += ((fz * mz + rz * mx) / n * sp - p.vz) * k;
        const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
        if (!blocked(nx, p.z)) p.x = nx; else p.vx = 0;
        if (!blocked(p.x, nz)) p.z = nz; else p.vz = 0;
        p.x = Math.min(w.W - .5, Math.max(.5, p.x));
        p.z = Math.min(w.D - .5, Math.max(.5, p.z));
        const mv = Math.hypot(p.vx, p.vz);
        p.bob += mv * dt * 2.4;
        w.moving = mv > .6;
    }
    eye = [p.x, 1.65 + (w.moving ? Math.sin(p.bob) * .035 : 0), p.z];
    fwd = [Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)];
    w.tg = S === 'play' ? target() : null;
    if (w.srch) {
        if (w.moving || !w.tg || w.tg.f !== w.srch.f)
            w.srch = null;
        else {
            w.srch.t += dt / .85;
            if (rnd() < dt * 12)
                SFX.rustle();
            if (w.srch.t >= 1)
                finishSearch();
        }
    }
    if (w.k === 'room' && w.running && S !== 'paused' && !w.finished)
        w.time += dt;
    toastT -= dt;
    if (toastT <= 0)
        $('toast').textContent = '';
}

function loop(t) {
    const dt = Math.min(.05, (t - last) / 1000);
    last = t;
    now = t;
    if (S !== 'menu' && world) {
        update(dt);
        updateHeld(S === 'paused' ? 0 : dt);
        render(world, eye, fwd, world.tg);
        if (S === 'play' || S === 'paused')
            drawHand();
        drawOverlay();
        drawMini();
        if ((hudT += dt) > .1) {
            hudT = 0;
            updateHud();
        }
    }
    if (S === 'menu')
        drawPreview();
    requestAnimationFrame(loop);
}

addEventListener('keydown', e => {
    if (e.code.startsWith('Arrow') || e.code === 'Space')
        e.preventDefault();
    K[e.code] = true;
    if (e.repeat)
        return;
    if (e.code === 'Escape' || e.code === 'KeyP')
        return togglePause();
    if (S !== 'play')
        return;
    if (e.code === 'KeyE' || e.code === 'Space')
        act();
    if (e.code === 'KeyB')
        bagOpen = !bagOpen;
    const n = +e.code.replace('Digit', '');
    if (n >= 1 && n <= bag.length)
        selectTool(n - 1);
    if (e.code === 'KeyQ')
        selectTool(held ? bagSel + 1 : bagSel);
    if (e.code === 'KeyX')
        held = !held;
    if (e.code === 'KeyF')
        useTool();
});
addEventListener('keyup', e => { K[e.code] = false; });
addEventListener('blur', () => { K = {}; });
addEventListener('resize', resize);
addEventListener('mousemove', e => {
    if (locked && S === 'play' && world) {
        /* Large jumps are capped so the view never suddenly spins. */
        const k = V.sens * .000025, cap = v => Math.max(-100, Math.min(100, v));
        world.p.yaw += cap(e.movementX) * k;
        world.p.pitch = Math.max(-1.2, Math.min(1.2, world.p.pitch - cap(e.movementY) * k));
    }
});
document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === cv;
    if (!locked && S === 'play' && world)
        togglePause();
});
cv.addEventListener('click', () => { if (S === 'play') lock(); });
/* The first click captures the mouse; after that, clicking uses the held tool. */
cv.addEventListener('mousedown', e => { if (e.button === 0 && locked) useTool(); });
cv.addEventListener('wheel', e => { if (S === 'play' && e.deltaY) selectTool(held ? bagSel + Math.sign(e.deltaY) : bagSel); }, { passive: true });

/* ---------- Buttons ---------- */
const click = (id, fn) => $(id).addEventListener('click', fn);
click('start-btn', () => {
    ac();
    enterHub();
    if (!V.met)
        talk(COACH, 'COACH VOLT', '🧑‍🏫', () => { V.met = true; if (!V.tut) V.tut = 1; save(); closeUI(); });
});
click('how-btn', () => showScreen('how'));
click('progress-btn', () => showScreen('progress'));
click('menu-btn', () => showScreen('settings'));
click('exit-btn', () => $('exit-screen').classList.add('active'));
click('exit-cancel-btn', () => $('exit-screen').classList.remove('active'));
click('exit-confirm-btn', () => {
    $('exit-screen').classList.remove('active');
    try {
        window.close();
    }
    catch (err) { /* browsers may refuse */ }
    showScreen('goodbye');
});
document.querySelectorAll('.back-menu').forEach(b => b.addEventListener('click', () => showScreen('menu')));
click('pause-btn', () => { if (S === 'play') togglePause(); });
click('resume-btn', togglePause);
click('pause-menu-btn', toMenu);
click('power-btn', () => {
    if (S === 'play' && world.k === 'room') {
        $('power-msg').textContent = 'Spend stars to get help. The timer keeps running!';
        $('power-info').innerHTML = '';
        renderPower();
        openUI('power');
    }
    else if (S === 'play')
        toast('Power-ups work inside a laboratory.');
});
click('hint-btn', buyHint);
click('reveal-btn', buyReveal);
click('power-back', closeUI);
click('talk-prev', () => { talkI--; renderTalk(); });
click('talk-next', () => {
    if (talkI < talkL.length - 1) {
        talkI++;
        renderTalk();
    }
    else if (talkDone)
        talkDone();
});
click('tool-ok', closeUI);
click('ask-back', closeUI);
click('comp-back', closeUI);
click('res-hub', enterHub);
click('reset-btn', () => {
    if (confirm('Erase all progress?')) {
        V.prog = { wood: 0, weld: 0, elec: 0, proj: 0 };
        V.best = { wood: [], weld: [], elec: [], proj: [] };
        V.stars = 0;
        V.xp = 0;
        V.tut = 0;
        V.ck = null;
        V.met = false;
        V.found = [];
        save();
    }
});
$('ask-opts').addEventListener('click', e => { const b = e.target.closest('button'); if (b) answer(b.dataset.t); });
$('comp-levels').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled)
        return;
    if (b.dataset.p !== undefined) {
        applyOpt(C.proj.L[5], +b.dataset.p);
        enterRoom('proj', 5, true);
    }
    else
        enterRoom(b.dataset.id, +b.dataset.l);
});
$('quiz-opts').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) answerQ(b); });
click('quiz-next', () => {
    world.qz.i++;
    if (world.qz.i >= world.qz.tot)
        win();
    else
        renderQ();
});
click('continue-btn', continueGame);
click('save-btn', () => {
    const lv = checkpoint();
    save();
    $('save-btn').textContent = lv ? 'LEVEL SAVED!' : 'PROGRESS SAVED!';
    setTimeout(() => { $('save-btn').textContent = 'SAVE GAME'; }, 1500);
});
$('bag-slots').addEventListener('click', e => { const s = e.target.closest('.slot'); if (s) { selectTool(+s.dataset.i); bagOpen = true; } });
click('armory-btn', () => showScreen('armory'));
$('arm-grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { pick = b.dataset.a; renderArmory(); } });

/* ---------- Audio settings ---------- */
$('sfx-volume').value = V.sfx * 100;
$('music-volume').value = V.mus * 100;
$('music-on').checked = V.on;
$('sfx-volume').addEventListener('input', e => { ac(); V.sfx = e.target.value / 100; applyVol(); SFX.pick(); save(); });
$('music-volume').addEventListener('input', e => { ac(); V.mus = e.target.value / 100; applyVol(); tone(523, 1.2, 'sine', .08, MU); save(); });
$('music-on').addEventListener('change', e => { V.on = e.target.checked; applyVol(); save(); });

/* ---------- Look sensitivity (settings and pause menu) ---------- */
const sensInputs = document.querySelectorAll('.sens-input');
const showSens = () => {
    sensInputs.forEach(i => i.value = V.sens);
    document.querySelectorAll('.sens-value').forEach(s => s.textContent = V.sens);
};
sensInputs.forEach(i => i.addEventListener('input', () => { V.sens = +i.value; showSens(); save(); }));
showSens();

/* ---------- Start ---------- */
backfill();
showScreen('menu');
resize();
requestAnimationFrame(loop);
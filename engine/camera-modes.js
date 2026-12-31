// Declarative shot descriptions; engine/camera.js turns them into eye / look-at / field of view.
// frame: metres of the subject visible top to bottom. focal: mm (36 mm on the tall side of the 9:16 frame).
export function registerCameras(r) {
  const C = (n, d) => r.camera.register(n, { frame: 1.2, focal: 50, aim: 'chest', height: 0, move: 'push', push: .05, dof: .5, description: '', ...d });
  C('establishing', { frame: 6.5, focal: 28, aim: 'centre', height: 1.3, push: .12, dof: 0, description: 'high wide view of the place, slow push' });
  C('wide', { frame: 2.9, focal: 35, aim: 'body', height: .15, dof: .2, description: 'full body with surroundings' });
  C('mediumShot', { frame: 1.35, focal: 45, aim: 'chest', dof: .5, description: 'waist up' });
  C('closeUp', { frame: .68, focal: 70, aim: 'head', dof: .9, description: 'face and shoulders' });
  C('extremeCloseUp', { frame: .3, focal: 100, aim: 'head', dof: 1, description: 'eyes and mouth, or a small object' });
  C('tracking', { frame: 2.3, focal: 40, aim: 'body', height: .1, move: 'follow', push: 0, dof: .35, description: 'follows a moving target' });
  C('dollyIn', { frame: 1.5, focal: 45, aim: 'head', move: 'dolly', push: .45, dof: .7, description: 'moves towards the target' });
  C('dollyOut', { frame: 1.0, focal: 45, aim: 'head', move: 'dolly', push: -.8, dof: .6, description: 'moves away from the target' });
  C('orbit', { frame: 2.0, focal: 45, aim: 'chest', move: 'orbit', push: 35, dof: .5, description: 'circles the target (speed = degrees over the shot)' });
  C('overShoulder', { frame: .95, focal: 65, aim: 'head', move: 'ots', dof: .9, description: 'past the shoulder of "from" onto the target' });
  C('overhead', { frame: 3.2, focal: 40, aim: 'centre', height: 4.2, move: 'top', dof: 0, description: 'looks straight down' });
  C('lowAngle', { frame: 1.6, focal: 35, aim: 'head', height: -.95, dof: .4, description: 'from below, looking up' });
  C('highAngle', { frame: 1.7, focal: 40, aim: 'chest', height: 1.2, dof: .4, description: 'from above, looking down' });
  C('reactionShot', { frame: .8, focal: 65, aim: 'head', push: .16, dof: .9, description: 'quick push on a face' });
  C('rackFocus', { frame: 1.5, focal: 60, aim: 'head', move: 'rack', push: 0, dof: 1, description: 'focus travels from "focusFrom" to the target' });
}

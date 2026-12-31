// Character actions. Each action drives one channel, so actions on different channels run in parallel
// and a new action on the same channel replaces the previous one (cross-faded).
//   body: full-body motion clip   arms: inverse-kinematics hand action   head: head movement   face: expression
export function registerAnimations(r) {
  const A = (name, d) => r.animation.register(name, d);
  const body = (name, male, female = male, o = {}) => A(name, { channel: 'body', clips: { male, female }, loop: true, rate: 1, ...o });
  body('idle', 'idle_neutral_01', 'f_idle_neutral_01');
  body('stand', 'idle_neutral_02', 'f_idle_neutral_02');
  body('wait', 'idle_waiting_01', 'f_idle_waiting_01');
  body('nervous', 'idle_nervous_01', 'f_idle_nervous_01');
  body('lookAround', 'idle_look_around_01');
  body('walk', 'walk_neutral', 'f_walk_neutral', { move: 1.15 });
  body('run', 'run_neutral', 'run_neutral', { move: 3.0 });
  body('sit', 'sit_table_idle_neutral_01', 'f_sit_table_idle_neutral_01', { seated: true });
  body('talk', 'gestic_talk_neutral_01', 'f_gestic_talk_self-assured_01', { speaks: true });
  body('talkExcited', 'gestic_talk_excited_01', 'f_gestic_talk_excited_01', { speaks: true });
  body('talkRelaxed', 'gestic_talk_relaxed_01', 'f_gestic_talk_self-assured_01', { speaks: true });
  body('talkNervous', 'gestic_talk_nervous_01', 'f_hold_bag_talk', { speaks: true });
  body('sitTalk', 'sit_table_idle_neutral_01', 'f_sit_table_idle_neutral_01', { seated: true, speaks: true });
  body('laugh', 'gestic_laugh_loud', 'f_gestic_laugh_loud', { face: 'laugh' });
  body('wave', 'wave_01');
  body('clap', 'claphands_01');
  body('cheer', 'cheer_01');
  body('happy', 'cheer_03', 'cheer_03', { face: 'happy' });
  body('angry', 'gestic_listen_angry_01', 'f_idle_angry_01', { face: 'angry' });
  body('argue', 'gestic_listen_angry_01', 'f_gestic_talk_angry_01', { face: 'angry', speaks: true });
  body('confused', 'idle_scratch_head_01', 'idle_scratch_head_01', { face: 'confused' });
  body('disappointed', 'gestic_listen_deny_01', 'f_gestic_listen_sad_01', { face: 'sad' });
  body('think', 'idle_touch_face_01', 'idle_touch_face_01', { face: 'skeptical' });
  body('surprised', 'idle_neutral_02', 'f_idle_neutral_02', { face: 'surprised', lean: -.09 });
  body('crouch', 'crouch_idle');
  body('work', 'work_table');

  const arms = (name, pose, o = {}) => A(name, { channel: 'arms', pose, ...o });
  arms('usePhone', 'phone', { prop: 'smartphone' });
  arms('pickUp', 'pickUp', { needs: ['prop'], duration: 1.2 });
  arms('putDown', 'putDown', { needs: ['prop'], duration: 1.2 });
  arms('handOver', 'handOver', { needs: ['prop', 'to'], duration: 1.4 });
  arms('hold', 'hold', { needs: ['prop'] });
  arms('openDoor', 'openDoor', { duration: 1.4 });
  arms('point', 'point', { duration: 1.8 });
  arms('type', 'type');
  arms('read', 'read', { prop: 'paper' });
  arms('eat', 'eat');
  arms('drink', 'drink', { prop: 'teaGlass' });
  arms('drive', 'drive', { needs: ['vehicle'], seats: true });
  arms('ride', 'ride', { needs: ['vehicle'], seats: true });
  arms('release', 'none');

  A('nod', { channel: 'head', gesture: 'nod', duration: 1.2 });
  A('shakeHead', { channel: 'head', gesture: 'shake', duration: 1.3 });
  A('lookAt', { channel: 'head', gesture: 'look', needs: ['target'] });
  A('expression', { channel: 'face', needs: ['expression'] });
}

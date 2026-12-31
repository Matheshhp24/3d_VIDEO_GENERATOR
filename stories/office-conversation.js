// Office: two colleagues, a deadline and a laptop.
export default {
  schemaVersion: '1.0',
  title: 'Release Day',
  duration: 20,
  characters: [
    { id: 'meena', preset: 'office-employee-female' },
    { id: 'arjun', preset: 'office-employee-male', appearance: { accessories: ['spectacles', 'idCard'] } },
  ],
  environments: [{ id: 'office', preset: 'office', options: { signs: ['BRIGHTLINE SYSTEMS'] } }],
  props: [
    { id: 'phone', type: 'smartphone' },
    { id: 'file', type: 'paper', options: { title: 'RELEASE CHECKLIST' } },
  ],
  scenes: [
    {
      start: 0, end: 7, environment: 'office',
      actors: [
        { character: 'meena', mark: 'meetingLeft', animation: 'idle' },
        { character: 'arjun', mark: 'meetingRight', animation: 'idle' },
      ],
      props: [{ prop: 'file', holder: 'meena' }],
      events: [
        { time: 0.8, actor: 'meena', action: 'talk' },
        { time: 3.6, actor: 'meena', action: 'handOver', prop: 'file', to: 'arjun' },
        { time: 5, actor: 'meena', action: 'idle' },
        { time: 5.4, actor: 'arjun', action: 'read', prop: 'file', face: 'worried' },
      ],
      cameras: [
        { time: 0, type: 'establishing', target: ['meena', 'arjun'], distance: 6, height: 0.6 },
        { time: 2, type: 'wide', target: ['meena', 'arjun'] },
        { time: 5.3, type: 'mediumShot', target: 'arjun' },
      ],
      hud: [{ type: 'lowerThird', text: 'Release Day', sub: '6:40 PM, one build to go', start: 0.4, end: 3 }],
    },
    {
      start: 7, end: 13, environment: 'office', transition: { type: 'crossfade', duration: 0.6 },
      actors: [
        { character: 'arjun', mark: 'meetingRight', expression: 'worried' },
        { character: 'meena', mark: 'meetingLeft' },
      ],
      props: [{ prop: 'phone', holder: 'arjun', hidden: true }],
      events: [
        { time: 0.3, actor: 'arjun', action: 'usePhone', prop: 'phone', screen: { title: 'Build Status', lines: ['Unit tests passed', 'Lint passed', 'Deploy: FAILED'], button: 'RETRY' } },
        { time: 0.3, prop: 'phone', action: 'show' },
        { time: 2.8, actor: 'arjun', action: 'expression', expression: 'surprised' },
        { time: 3.6, actor: 'meena', action: 'confused' },
      ],
      cameras: [
        { time: 0, type: 'overShoulder', target: 'phone', from: 'arjun', side: 0.18, focalLength: 60 },
        { time: 2.8, type: 'closeUp', target: 'arjun' },
        { time: 4.2, type: 'reactionShot', target: 'meena' },
      ],
      soundEffects: [{ type: 'notification', time: 0.4 }, { type: 'comedy', time: 2.8, volume: 0.6 }],
    },
    {
      start: 13, end: 20, environment: 'office', transition: { type: 'fade', duration: 0.4 },
      actors: [
        { character: 'arjun', position: [0.55, 0, -0.8], rotation: -30, animation: 'talkExcited', expression: 'happy' },
        { character: 'meena', position: [-0.55, 0, -0.8], rotation: 30, expression: 'happy' },
      ],
      events: [
        { time: 2.2, actor: 'meena', action: 'clap' },
        { time: 2.2, actor: 'arjun', action: 'cheer' },
        { time: 2.3, action: 'effect', effect: 'confetti', position: [0, 2.1, -0.6] },
        { time: 4.6, actor: 'meena', action: 'nod' },
      ],
      cameras: [
        { time: 0, type: 'dollyIn', target: ['arjun', 'meena'] },
        { time: 4.3, type: 'orbit', target: ['arjun', 'meena'], speed: 0.5, transition: 'smooth' },
      ],
      hud: [{ type: 'card', text: 'Retry #3', value: 'GREEN', start: 2.2, end: 6.5 }],
      soundEffects: [{ type: 'typing', time: 0.2 }, { type: 'sparkle', time: 2.3 }],
    },
  ],
};

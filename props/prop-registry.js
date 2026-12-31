// Prop catalogue. hold.hands: 1 or 2. vehicle: rider seat (pelvis position) and hand grips, in the vehicle's space.
import { BUILDERS as B } from './props.js';

export function registerProps(r) {
  const P = (name, build, o = {}) => r.prop.register(name, { build, category: 'object', hold: null, screen: false, vehicle: null, radius: .15, ...o });
  const one = (lift = 0, rot = [0, 0, 0]) => ({ hands: 1, lift, rot }), two = (lift = 0, rot = [0, 0, 0]) => ({ hands: 2, lift, rot });
  P('smartphone', B.phoneBuild, { hold: one(-.07, [-.35, Math.PI, 0]), screen: true, radius: .09 });
  P('laptop', B.laptop, { hold: two(0), radius: .2 });
  P('table', B.tableProp, { category: 'furniture', radius: .7 });
  P('chair', B.chairProp, { category: 'furniture', radius: .4 });
  P('printer', B.printer, { category: 'furniture', radius: .35 });
  P('paper', B.paper, { hold: two(0, [1.25, Math.PI, 0]), radius: .2 });
  P('shoppingBag', B.shoppingBag, { hold: one(-.34), radius: .2 });
  P('drillMachine', B.drill, { hold: one(-.1), radius: .15 });
  P('toolbox', B.toolbox, { hold: one(-.27), radius: .25 });
  P('notebook', ({ kit }) => ({ group: kit.place('binder_notebook', new kit.THREE.Group(), .21, 'z', 'binder_notebook_closed') }), { hold: two(-.01), radius: .15 });
  P('pottedPlant', ({ kit }) => ({ group: kit.place('potted_plant_01', new kit.THREE.Group(), .65) }), { radius: .34 });
  P('books', B.books, { hold: two(-.04), radius: .2 });
  P('parcel', B.parcel, { hold: two(-.08), radius: .2 });
  P('groceries', B.groceries, { hold: two(-.14), radius: .25 });
  P('refrigerator', B.fridge, { category: 'furniture', radius: 1 });
  P('teaGlass', B.teaGlass, { hold: one(-.04), radius: .06 });
  P('monitor', B.monitorProp, { radius: .35 });
  P('keyboard', B.keyboard, { radius: .25 });
  P('wallet', B.wallet, { hold: { hands: 2, pose: 'bifold', lift: 0 }, radius: .117 });
  P('envelope', B.envelope, { hold: two(0, [1.25, Math.PI, 0]), radius: .15 });
  P('motorcycle', B.motorcycle, { category: 'vehicle', radius: 1, vehicle: { seat: [0, .86, -.28], handles: [[.27, 1.0, .38], [-.27, 1.0, .38]], feet: [[.2, .4, .02], [-.2, .4, .02]], engine: 'motorcycle' } });
  P('conceptCar', B.conceptCar, { category: 'vehicle', radius: 2.2, vehicle: { seat: [0, .34, .22], handles: [[-.15, .65, .71], [.15, .65, .71]], feet: [[-.12, .19, 1.27], [.12, .19, 1.27]], engine: 'car' } });
  P('car', B.car, { category: 'vehicle', radius: 2.2, vehicle: { seat: [-.36, .76, -.12], handles: [[-.22, 1.04, .5], [-.5, 1.04, .5]], feet: [[-.24, .45, .55], [-.48, .45, .55]], engine: 'car' } });
  P('autoRickshaw', B.autoRickshaw, { category: 'vehicle', radius: 1.3, vehicle: { seat: [0, .95, .2], handles: [[.24, 1.02, .68], [-.24, 1.02, .68]], feet: [[.15, .5, .6], [-.15, .5, .6]], engine: 'motorcycle' } });
  P('bus', B.bus, { category: 'vehicle', radius: 3.6, vehicle: { seat: [-.6, 1.55, 2.9], handles: [[-.45, 1.8, 3.25], [-.75, 1.8, 3.25]], feet: [[-.5, 1.2, 3.2], [-.7, 1.2, 3.2]], engine: 'car' } });
}

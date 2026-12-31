// Keep one identity per role across all scenes. Only rotate known stock rigs.
export function castRoles(story, registry, seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  function draw(pool) {
    state = (Math.imul(state,1664525)+1013904223) >>> 0;
    return pool[Math.floor(state / 4294967296 * pool.length)];
  }
  const stock = registry.model.all().filter(m=>m.profile==='makehuman'||/^(male|female)-adult-/.test(m.name));
  const used = new Set();
  return Object.fromEntries((story.characters||[]).map(c=>{
    const a=c.appearance||{}, original=a.model||registry.character.get(c.preset).model;
    const base=stock.find(m=>m.name===original);
    let model=original;
    if(seed!=='fixed' && base && !a.hairstyle) {
      const pool=stock.filter(m=>m.gender===base.gender);
      const fresh=pool.filter(m=>!used.has(m.name));
      const detailed=fresh.filter(m=>m.profile==='makehuman');
      model=draw(detailed.length?detailed:fresh.length?fresh:pool).name;
    }
    used.add(model);
    return [c.id,model];
  }));
}

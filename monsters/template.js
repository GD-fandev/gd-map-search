export function createRenderer({t,name,catalogs,maps,lang,admission,level}){
const esc = text => String(text ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors={ice:'#67c7ff',fire:'#ff8070',divine:'#f2c94c',neutral:'#f2f2f2',poison:'#c292ed',disease:'#89ce81',petrify:'#b1b8bf'};
const row=(label,body)=>`<div class="row"><span>${t(label)}</span><div>${body}</div></div>`;
function attrs(ids){return ids.length?ids.map(id=>`<span class="attr" style="color:${colors[id]||'#e2cba2'}">${esc(name(catalogs.attributes.get(id)))}</span>`).join(''):`<span class="unknown">${t('unrecorded')}</span>`;}
function names(ids,catalog){return ids.length?ids.map(id=>esc(name(catalogs[catalog].get(id)))).join(' · '):t('unrecorded');}
function magic(m){return m.magicAttackIds.length?names(m.magicAttackIds,'magic_attacks'):m.magicAttack===false?t('unused'):m.magicAttack===true?`${t('used')} · ${t('unrecorded')}`:t('unknown');}
function range(m){return m.levelRange?.min!=null?`Lv ${m.levelRange.min}–${m.levelRange.max ?? '?'}`:t('unrecorded');}
function entry(m){return m.entry?`Lv ${m.entry.min}${m.entry.max==null?t('above'):'–'+m.entry.max}${m.entry.kind==='boarding'?' · '+t('boarding'):''}`:t('unknown');}
function status(m){const a=admission(m,level());const key={eligible:'good',blocked:'bad',unknown:'unknown',unset:'unset'}[a];return `<span class="${key==='unset'?'unknown':key}">${t(key)}</span>`;}
function pk(m){return m.isPKArea?'<span class="pill pk">PK</span>':'';}
function monsterDetail(m){
  const aliases=m.aliases?.[lang]||[];
  return `<div class="detailHead"><div class="portrait"><img src="${esc(m.image)}" alt="${esc(name(m))}"></div><div><h2 id="detailTitle" tabindex="-1">${esc(name(m))}</h2>${aliases.length?`<p>${t('aliases')} ${esc(aliases.join(' · '))}</p>`:''}</div></div><div class="detailSection">${row('attack',attrs(m.attackAttributeIds))}${row('weakness',attrs(m.weaknessAttributeIds))}${row('magic',magic(m))}${row('drops',names(m.dropItemIds,'items'))}</div><div class="detailSection"><h3>${t('habitats')} <span class="pill">${m.mapIds.length}${t('places')}</span></h3>${m.mapIds.map(id=>{const r=maps.get(id);return `<div class="habitat"><button data-region="${esc(id)}">${esc(name(r))}${pk(r)} ↗<small>${t('habitatLevel')} ${range(r)}</small></button><div>${t('entry')} <strong>${entry(r)}</strong><br>${status(r)}</div></div>`;}).join('')||`<p>${t('unrecorded')}</p>`}</div>${m.notes?.[lang]?`<div class="detailSection"><h3>${t('notes')}</h3><p>${esc(m.notes[lang])}</p></div>`:''}`;
}

return monsterDetail
}

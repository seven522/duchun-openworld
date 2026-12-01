# 《菇真人》总美术圣经与全量标准 Prompt 资产表（V1.0）

> **统一画风定位**：**暗黑本草水墨志怪风（Dark Herbal Ink Cryptid）**  
> **参考灵感融合**：古籍《山海经》/ 宋元本草药图枯墨勾勒 × 阴郁志怪生物肌理 × 幽荧菌丝点彩（非 Q 版、非日漫萌系、非高饱和 3D 网游厚涂）  
> **本表双用途**：① 直接驱动本环境分批生图与一致性验收；② 作为完整标准 Prompt 资产表，方便你随时无缝导入 GPT 6.2 Astra ultra 或任何外部生图模型进行一键全量重绘。

---

## 一、全项目美术基线（锁死画风统一性的核心硬规则）

| 维度 | 强制统一规则（Fixed） | 允许变化范围（Allowed） | 严禁出现（Forbidden） |
|---|---|---|---|
| **画布底色** | 深墨熏纸暗底 `#131613` ~ `#222620`，边缘自然水墨暗角晕染，略带宣纸纤维微颗粒 | 仅允许在主体背后透出极淡的所属流派色雾气（占比 ≤ 18%） | 纯白底、高饱和彩虹背景、现代科技网格、照片级实景背景 |
| **线稿笔触** | 中国传统焦墨枯笔钩勒（外轮廓沉厚 `#080a08`，菌褶/骨棱/衣褶用干笔皴擦） | 仙菇与三阶菌化允许增加细密荧光丝线描边 | 矢量扁平色块、光滑赛璐璐细黑线、AI 塑料感 3D 渲染 |
| **明暗分组** | 严格三阶暗调明暗：60% 暗墨阴影 + 28% 枯骨旧宣纸中灰 `#9a907c`~`#cfc3a8` + 12% 幽荧点彩 | Boss 与仙菇高光面积可略增至 16% | 过曝强日照、柔光磨皮网红脸、粉嫩高明度色块 |
| **五道点彩色板** | 每张图**仅以 1 种主点彩色发光**：毒腐 `#63d284`（毒翠）、血霉 `#de5260`（暗绯）、骨癣 `#e8dec6`（枯骨白）、雷丝 `#68b0ff`（幽靛）、幻孢 `#ba85ff`（苍紫）、仙秘 `#e5bc63`（古金） | 双流派畸变菇与母菌尊允许出现 2 种克制荧光 | 霓虹赛博灯管感、高饱和五颜六色杂乱发光 |
| **构图裁切** | **1:1 正方形构图**，主体完整居中并四周留 14%–18% 水墨呼吸边距，专为圆形/圆角图鉴框无损裁切 | Boss 略带压迫感向左侧微倾；人物统一半身 3/4 肖像 | 切掉头顶或菌伞、画中自带边框/文字/印章/水印/UI 按钮 |
| **世界观约束** | 所有真菌必须呈现出“活体寄生、药理本草与阴森修仙”的真实生物结构（菌褶、孢囊、菌丝根须、宿主骨皮融合） | 允许夸张古籍志怪形态 | 卡通可爱蘑菇人、马里奥红白波点可爱蘑菇、现代实验室玻璃器皿 |

---

## 二、统一画风后缀（Master Style Prompt Suffix — 适用于一切外部/内置模型）

> 将下方英文基线后缀拼接到任意单张资产 Prompt 末尾，即可在不同模型间保持极高画风一致性：

```text
Dark Chinese herbal ink-wash cryptid illustration, Song-Dynasty pharmacopoeia woodblock-and-ink aesthetic fused with dark bioluminescent mycology horror. Heavy dry-brush charcoal black ink linework (#080a08) with textured ink-wash shading, resting on a dark smoked aged rice-paper background (#141814 to #222620) with subtle parchment fiber grain and vignette. Strict dark chiaroscuro lighting: 60% deep smoky ink shadows, 28% weathered bone-parchment midtones, 12% eerie bioluminescent fungal glow. Square 1:1 composition, subject cleanly centered with 16% breathing margin for circular game portrait framing. Strictly NO text, NO calligraphy, NO watermarks, NO borders, NO cute anime style, NO glossy 3D CGI.
```

---

## 三、全量 48 张核心美术资产标准 Prompt 清单

### A. 主角三阶段异变立绘（3 张 · 锁定同一青年冷峻面骨）
1. `hero_stage1` — **一阶·凡躯初入菌道**：Lean, cold-eyed young Chinese rogue cultivator in a weathered dark-slate tattered herbalist cloak, sharp pale cheekbones, messy dark ink hair tied with hemp cord, holding a faintly glowing emerald spore vial near chest, faint specks of jade spore dust drifting around collar, calm ruthless expression, 3/4 bust portrait facing right. Accent glow: subtle venomous emerald `#63d284`.
2. `hero_stage2` — **二阶·脉融半菌化**：Same cold lean young Chinese cultivator identity (identical facial structure and dark hemp-tied hair), pale glowing emerald and violet mycelial veins creeping across neck and jaw, jagged bone-lichen fungal crust growing along left shoulder of tattered dark cloak, eyes faintly glowing pale violet, eerie spore mist rising. Accent glow: bioluminescent emerald `#63d284` and pale bone `#e8dec6`.
3. `hero_stage3` — **三阶·菌化魔尊真身**：Same cold young Chinese cultivator identity evolved into a terrifying dark fungal sovereign, fractured bone-fungal mantle across shoulders, luminous crimson-and-violet mycelial halo and floating translucent fungal tendrils behind head, cracked porcelain-like skin veined with dark bioluminescent spores, ruthless glowing eyes. Accent glow: crimson-violet `#de5260` & `#ba85ff`.

### B. 五域首领立绘（5 张 · 压迫感巨物/魔修半身像）
4. `boss_mire_hydra` — **第一域霸主 · 腐沼毒蛟**：Monstrous dark-ink swamp wyrm-hydra encrusted with giant glowing emerald shelf mushrooms and dripping toxic spore sacs along its serpentine neck, gnarled horned skull half-submerged in black mire mist, facing left. Accent glow: venomous emerald `#63d284`.
5. `boss_bone_treant` — **第二域霸主 · 枯骨松王**：Towering ancient dead pine tree-fiend fused with bleached animal ribcages and razor-sharp white bone-fungus spikes erupting from its bark torso, hollow skull-like knot glowing cold ivory, facing left. Accent glow: pale bone ivory `#e8dec6`.
6. `boss_blood_fiend` — **第三域霸主 · 血锈魔修·厉煞**：Brutal demonic blood-path cultivator clad in rusted iron-and-crimson fungal plates, veins bulging with luminous crimson mold, wielding a serrated cleaver overgrown with bleeding red mushroom gills, maniacal ruthless gaze, facing left. Accent glow: crimson-rust `#de5260`.
7. `boss_volt_matriarch` — **第四域霸主 · 雷焦母伞**：Colossal charred floating mushroom matriarch with a cracked obsidian-bark cap crackling with eerie cobalt-blue electric mycelial filaments hanging like lightning jellyfish tendrils. Accent glow: eerie cobalt blue `#68b0ff`.
8. `boss_ancient_mother` — **终极霸主 · 太古母菌尊**：Primordial cosmic dark-ink fungal deity formed from an immense cathedral-like crown of ancient translucent mushroom caps, spiraling pale-violet and antique-gold mycelial neural roots, terrifying serene eyeless visage veiled in glowing spores. Accent glow: spectral violet `#ba85ff` & antique gold `#e5bc63`.

### C. 六大暗黑江湖人物肖像（6 张）
9. `npc_guyue_han` — **古月寒（正道伪君子）**：Handsome aristocratic young righteous sect heir in crisp pale-ash brocade robes, holding a folded ink fan, polite thin smile hiding cold scheming eyes, subtle dark ink shadow behind him. Accent glow: muted jade-gold `#c4b686`.
10. `npc_bone_granny` — **白骨婆（鬼市炼菇老怪）**：Hunched one-eyed elderly witch-alchemist draped in patched black rags, bony gnarled fingers crusted with pale white bone-lichen fungus, one cloudy eye and one sharp gleaming eye, eerie bronze furnace glow from below. Accent glow: pale bone `#e8dec6` & dim ember `#c9884a`.
11. `npc_blood_butcher` — **血屠子（魔道血修）**：Scarred broad-shouldered demonic butcher-cultivator wearing a blood-stained leather apron stitched with crimson parasitic fungi, grim ruthless smirk, dark crimson spore mist around shoulders. Accent glow: deep crimson `#de5260`.
12. `npc_qinglan_warden` — **青岚执事（药宗执法女修）**：Stern austere female sect enforcer in dark teal-and-black high-collared robes, hair pinned with a bone needle, holding a cold glowing cyan-blue spore-inspecting lantern, piercing unwavering gaze. Accent glow: cold cyan-blue `#68b0ff`.
13. `npc_achou` — **盲眼菌奴·阿丑（畸变幸存者）**：Thin frail ragged servant whose eyes are gently sealed over by delicate glowing pale-violet mycelial threads, peaceful melancholy expression, cupping a tiny luminescent mutant mushroom in weathered hands. Accent glow: soft spectral violet `#ba85ff`.
14. `npc_mother_envoy` — **太古残灵·母菌使（守渊残影）**：Ancient spectral robed sage figure woven entirely from translucent antique-gold and smoky-ink mycelial filaments, faceless hood glowing softly from within, drifting spore particles. Accent glow: antique gold `#e5bc63`.

### D. 五大病菌本草解剖图谱（5 张）
15. `pathogen_rot` — **腐朽噬灵菌谱**：Dark ancient pharmacopoeia specimen plate showing emerald-glowing parasitic fungal hyphae and bursting spore pods devouring dark withered roots. Accent: `#63d284`.
16. `pathogen_blood` — **噬血红霉菌谱**：Dark herbal specimen plate depicting pulsating crimson mold filaments branching like arterial capillaries with glistening blood-red spore droplets. Accent: `#de5260`.
17. `pathogen_bone` — **铁皮骨癣菌谱**：Dark herbal specimen plate depicting calcified pale-ivory chitinous bone-fungus plates interlocking like jagged skeletal armor scales. Accent: `#e8dec6`.
18. `pathogen_thunder` — **雷丝神经菌谱**：Dark herbal specimen plate depicting luminous cobalt-blue electric mycelial nerve fibers branching in crackling lightning synapses. Accent: `#68b0ff`.
19. `pathogen_illusion` — **幻梦脑孢菌谱**：Dark herbal specimen plate depicting surreal spectral-violet spiral brain-coral fungus emitting hypnotic swirling spore rings and ghostly eyes. Accent: `#ba85ff`.

### E. 二十九株核心菌株 / 仙菇 / 败炼畸变菇图鉴（29 张）
*(按转数与流派严格锁定相同暗黑本草博物标本构图：居中单株孤本、可见菌伞/菌褶/根须与对应流派微光)*
20. `gu_toxic_umbrella`（一转·毒伞菇）：Slender crooked black-ink mushroom with an inverted jagged dark cap dripping luminous emerald venomous spore droplets from exposed gills.
21. `gu_blood_speck`（一转·血斑菌）：Cluster of three sinister dark-flesh mushrooms speckled with glowing crimson blood pustules and sinewy red root tendrils.
22. `gu_bone_lichen`（一转·白骨藓）：Jagged pale-ivory calcified shelf fungus shaped like miniature interlocked vertebrate bone plates over dark bark.
23. `gu_volt_thread`（一转·电丝菌）：Tall whip-thin charcoal mushroom whose filamentous crown crackles with tiny cobalt-blue static arcs.
24. `gu_mist_spore`（一转·迷魂孢）：Translucent bell-shaped smoky mushroom releasing delicate spiraling violet hallucinogenic smoke rings.
25. `gu_skin_veil`（一转·伪肤菇）：Gossamer paper-thin translucent parchment-like veil mushroom resembling a pale sculpted mask with faint antique-gold veins.
26. `gu_corrode_cap`（二转·蚀甲腐菌）：Heavy blistered dark-bronze mushroom dissolving an ancient rusted iron fragment with sizzling emerald acid spores.
27. `gu_leech_crimson`（二转·吸血红伞）：Broad blood-agate umbrella mushroom with barbed crimson tendrils dangling like leech filaments beneath its glowing red gills.
28. `gu_iron_bone_cap`（二转·铁皮骨菇）：Thick iron-grey armored dome mushroom rimmed with sharp pale bone teeth and dry-brush metallic cracks.
29. `gu_shock_umbrella`（二转·惊雷伞）：Wide storm-black pagoda-tiered mushroom crackling intensely with jagged blue lightning veins along its ribs.
30. `gu_decoy_cocoon`（二转·替身菌茧）：Hollow humanoid-shaped cocoon woven from silvery-violet fungal silk, faintly glowing with a phantom silhouette inside.
31. `gu_essence_mother`（二转·聚元母菇）：Bulbous ancient-gold lantern-like fungus cradling a miniature swirling pool of luminescent azure-gold spiritual essence inside its translucent belly.
32. `gu_plague_matriarch`（三转·万瘟毒母）：Grand multi-tiered dark emerald mushroom suspending dozens of swollen glowing green plague spore bladders under its canopy.
33. `gu_blood_skull_cap`（三转·血颅洗窍菇）：Macabre crimson-jade mushroom whose cap naturally forms a hollow grinning human skull dripping glowing blood nectar.
34. `gu_bone_king_cap`（三转·白骨菌王）：Crowned colossal pale-bone mushroom sprouting thorny skeletal antlers and an ivory-ribbed stem.
35. `gu_abyss_volt_web`（三转·九幽雷丝网）：Spiderweb-like radial lattice mushroom spun from blazing cobalt-blue high-voltage mycelial wires.
36. `gu_thousand_face_cap`（三转·千面幻菇）：Unsettling pale-violet rippled mushroom whose cap folds subtly form faint agonized whispering human faces in ink shadow.
37. `gu_abyss_rot_cap`（四转·灭世腐渊菇）：Abyssal obsidian crater-shaped mushroom spewing a vortex of bright venomous emerald rot flames and decaying spores.
38. `gu_asura_blood_cap`（四转·修罗血海菇）：Towering six-armed coral-like crimson blood fungus swirling with a miniature tempest of arterial scarlet mist.
39. `gu_sky_volt_brain`（四转·天雷菌脑）：Pulsating convoluted brain-shaped fungal mass floating above scorched roots, coursing with bright electric cobalt lightning.
40. `gu_nightmare_cap`（四转·梦魇孢尊）：Floating dark-violet crescent-horned mushroom cradling a sinister slit-pupil eye made of glowing purple mycelium.
41. `gu_hundred_plague_cap`（五转·苍生百病菇）：Majestic terrifying five-fold ancient mushroom combining emerald rot, crimson blood veins, pale bone ridges, blue arcs, and violet spores in dark harmony.
42. `gu_immortal_bone_cap`（五转·骨皇不死菌）：Sacred ominous ivory-gold ossuary mushroom rising from a shattered ribcage, glowing with indomitable pale-gold vitality.
43. `gu_spring_autumn_cap`（六转仙菇·春秋蜕菌）：Ethereal immortal fungus shaped like a luminous antique-gold cicada husk fused with half-withered autumn and half-blooming jade-spring mushroom wings, time-ripple ink rings around it.
44. `gu_mother_hive_cap`（六转仙菇·万菌母巢）：Transcendent dark-ink sacred fungal crown radiating delicate antique-gold and spectral-violet mycelial galaxies from an ancient heart core.
45. `gu_mut_mad_laugh`（畸变·笑面疯孢）：Twisted asymmetric violet-black mutant mushroom whose cracked cap splits open into an eerie wide grinning mouth puffing manic purple spores.
46. `gu_mut_blood_bone`（畸变·双生血骨菇）：Conjoined twin-stem freak mushroom: one cap bleached jagged bone, the other weeping crimson blood mold, stalks violently braided together.
47. `gu_mut_reverse_volt`（畸变·倒流腐雷菌）：Unstable inverted mutant fungus fusing sizzling emerald toxic droplets with chaotic cobalt-blue reverse-arcing lightning filaments.
48. `gu_mut_blind_eater`（畸变·噬窍盲菇）：Capless eyeless dark-ink fungal maw ringed with glowing emerald-gold sensory cilia swallowing spiraling wisps of pale essence.

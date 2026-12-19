export type ImagineInspirationCoverAspect = "1:1" | "4:3" | "3:4" | "16:9" | "9:16";

export type ImagineInspirationTemplate = {
  id: string;
  title: string;
  prompt: string;
  aspect: string;
  coverAspect: ImagineInspirationCoverAspect;
};

const COVER_DIR = "/brand/imagine/inspiration";

export function imagineInspirationCoverUrl(id: string): string {
  return `${COVER_DIR}/${id}.png`;
}
export const IMAGINE_INSPIRATION: readonly ImagineInspirationTemplate[] = [
  {
    id: "character-sheet",
    title: "Character sheet",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A character sheet of the same person, front side and three-quarter, consistent wardrobe and face, cream studio, identity lock, no extra characters",
  },
  {
    id: "product-sheet",
    title: "Product sheet",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "A product sheet of a ceramic bottle: hero, three-quarter, top, and scale, identical lighting, catalog retouch, cream sweep",
  },
  {
    id: "prop-sheet",
    title: "Prop sheet",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "A prop sheet of a red enamel mug: hero, three-quarter, handle detail, and scale, same lighting, identity lock, cream studio",
  },
  {
    id: "scene-map",
    title: "Scene map",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A scene map of a sunlit loft, top-down plan plus labeled zones for table, sofa, and window, architectural, cream paper, no tiny unreadable type",
  },
  {
    id: "scene-wireframe",
    title: "Scene wireframe",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A scene wireframe of the same loft in perspective, clean line construction, vanishing points, furniture as simple volumes, cream ground",
  },
  {
    id: "moodboard",
    title: "Moodboard",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "A moodboard of stills for one look: linen, oak, sage, late sun, eight photographs in a loose grid, no logos",
  },
  {
    id: "cutaway",
    title: "Cutaway",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "Technical product cutaway of a wireless headphone, labeled layers in clean sans type, exploded internals, white studio, precise industrial illustration",
  },
  {
    id: "shop-stills",
    title: "Shop stills",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "E-commerce pack of a ceramic pour-over set on linen, three matching angles, soft daylight, seamless cream sweep, catalog retouch",
  },
  {
    id: "app-icons",
    title: "App icons",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A set of eight iOS app icons on a pale grid, rounded squares, one sage leaf mark, one camera, one chat bubble, one spark, glossy but restrained",
  },
  {
    id: "custom-emoji",
    title: "Custom emoji",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A sticker sheet of original emoji: a tiny espresso cup, a lightning bolt, a wink, a paper plane, glossy 3D, iMessage style, white background",
  },
  {
    id: "editorial-poster",
    title: "Editorial poster",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Editorial product poster of a glass perfume bottle, oversized type, grain, fashion-magazine lighting, sage and ink palette, generous negative space",
  },
  {
    id: "props-kit",
    title: "Props kit",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "Flat lay UI props kit: phones, cards, pins, tape, a mouse, a mug, isometric, soft shadows, muted atelier colors, ready to drop into a mock",
  },
  {
    id: "photo-retouch",
    title: "Photo retouch",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Before-and-after portrait retouch of the same woman, left slightly flat window light, right lifted shadows, even skin, cinematic color, split frame",
  },
  {
    id: "smart-crop",
    title: "Smart crop",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A wide cafe scene reframed as a tight 1:1 hero crop, subject locked on a person laughing mid-sip, shallow depth, magazine crop marks faintly in the margin",
  },
  {
    id: "profile-lock",
    title: "Profile lock",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "Circle-cropped profile still of a young founder, warm rim light, charcoal knit, quiet confidence, social-ready, no text",
  },
  {
    id: "recast-color",
    title: "Recast color",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "Same leather sneaker in three colorways side by side, sage, ember, and ink, identical lighting, product-studio precision",
  },
  {
    id: "brand-mascot",
    title: "Brand mascot",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A friendly studio mascot: a small sage fox in a linen work shirt, 3D character turnaround energy, soft bounce light, brand-ready",
  },
  {
    id: "lived-in",
    title: "Lived-in",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "Empty white apartment staged into a lived-in loft: oak table, linen sofa, stacked books, late sun, photoreal interior, same camera as the empty shell",
  },
  {
    id: "restyle",
    title: "Restyle",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Restyle a sunlit kitchen into a moody 1970s supper club, same architecture, velvet, brass, candlelight, cinematic grade",
  },
  {
    id: "new-backdrop",
    title: "New backdrop",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A ceramic mug cut clean from its original table and placed on wet midnight asphalt with neon rain, seamless composite, product still holds scale",
  },
  {
    id: "contact-sheet",
    title: "Contact sheet",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "A photo collage contact sheet of one face across eight frames: laugh, glance, profile, hands, film rebate, analog border",
  },
  {
    id: "hero-reveal",
    title: "Hero reveal",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "Hero product reveal of a matte bottle rising from fog on black acrylic, rim light, slow-luxury still, dust motes, no logo type",
  },
  {
    id: "game-sprite",
    title: "Game sprite",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A clean character sprite sheet of a courier in a sage jacket, idle and run, pixel-crisp edges, game-ready, pale background",
  },
  {
    id: "ugc-stills",
    title: "UGC stills",
    aspect: "9:16",
    coverAspect: "9:16",
    prompt:
      "Handheld UGC still of a friend unboxing a cream bottle at a kitchen island, phone flash, real mess, authentic social crop",
  },
  {
    id: "studio-headshot",
    title: "Studio headshot",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Professional studio headshot, 85mm look, soft key, charcoal seamless, tailored navy, catchlights, LinkedIn-grade",
  },
  {
    id: "pencil-study",
    title: "Pencil study",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Graphite sketch of a runner tying a shoe, construction lines, cross-hatch, cream paper, museum study",
  },
  {
    id: "vinyl-stickers",
    title: "Vinyl stickers",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "Die-cut vinyl sticker pack: a cassette, a chili, a tiny satellite, thick white border, glossy, scattered on a desk",
  },
  {
    id: "neon-eighties",
    title: "Neon eighties",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "1980s night-drive flashback, chrome Trans Am, magenta grid horizon, VHS grain, airbrushed sunset, synthwave still",
  },
  {
    id: "caricature",
    title: "Caricature",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Gentle caricature of a chef with an oversized toque and tiny espresso, ink and wash, exaggerated but kind, cream ground",
  },
  {
    id: "anime-still",
    title: "Anime still",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "Anime still of two friends on a train platform at dusk, wind in coats, lens flares, Ghibli-adjacent warmth, cinematic wide",
  },
  {
    id: "underwater",
    title: "Underwater",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Underwater portrait in a sunlit pool, fabric blooming, caustics on skin, slow hair, editorial aqua",
  },
  {
    id: "enamel-pins",
    title: "Enamel pins",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A tray of hard enamel pins: a tiny office plant, a moon, a key, gold metal lines, cluttered collector board",
  },
  {
    id: "hand-lettering",
    title: "Hand lettering",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Hand-lettered phrase Let's make this on textured paper, ink flourishes, a fountain pen beside it, warm desk lamp",
  },
  {
    id: "interior-study",
    title: "Interior study",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "Interior design study of a reading nook, oak, linen, one olive chair, afternoon light, architectural photography",
  },
  {
    id: "disco-night",
    title: "Disco night",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "Disco still, mirrorball shards across a sequin jacket, crowded dance floor, grainy flash, 1977 energy",
  },
  {
    id: "app-mock",
    title: "App mock",
    aspect: "9:16",
    coverAspect: "9:16",
    prompt:
      "Mobile app mockup of a quiet habit tracker, sage accents, large type, phone on a marble desk, realistic UI, no tiny unreadable labels",
  },
  {
    id: "avatar-3d",
    title: "3D avatar",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A stylized 3D avatar bust, short curls, linen shirt, Pixar-adjacent materials, studio turntable lighting",
  },
  {
    id: "chibi-pack",
    title: "Chibi pack",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "Chibi sticker pack of a designer at her desk: typing, coffee, stretch, tiny and round, pastel outlines, white ground",
  },
  {
    id: "cross-section",
    title: "Cross-section",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "Architectural cross-section of a townhouse, rooms stacked, tiny furniture, labeled in small caps, blueprint cream and ink",
  },
  {
    id: "field-guide",
    title: "Field guide",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Animal field-guide plate of a red fox, annotated callouts, scientific illustration, cream paper, museum print",
  },
  {
    id: "makeup-map",
    title: "Makeup map",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A makeup guide still: a face chart with soft swatches, brushes, a rose cream, clean beauty editorial",
  },
  {
    id: "wanderlust",
    title: "Wanderlust",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Travel still of a sunlit alley in Lisbon, laundry overhead, a film camera on a cafe table, wanderlust postcard",
  },
  {
    id: "research-board",
    title: "Research board",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "A research visual: cork board of maps, Polaroids, string, one circled harbor, detective-board clarity, warm lamp",
  },
  {
    id: "scribble",
    title: "Scribble",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "Loose ink scribble of a city skyline that still reads as architecture, leftover coffee stain, notebook page",
  },
  {
    id: "recipe-cards",
    title: "Recipe cards",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Illustrated recipe card for lemon pasta, watercolor ingredients, handwritten title, olive oil sheen, cookbook page",
  },
  {
    id: "blueprint",
    title: "Blueprint",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Blueprint poster of a sailboat, white lines on deep cyan, dimensions, title block, gallery print",
  },
  {
    id: "color-season",
    title: "Color season",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "Color analysis still: drapes of sage, ember, and ivory around a seated person, true-light studio, palette chips beside them",
  },
  {
    id: "night-flash",
    title: "Night flash",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Nighttime direct-flash street portrait, wet pavement, red taillights, unposed, Magnum energy",
  },
  {
    id: "comic-panel",
    title: "Comic panel",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A three-panel comic of someone missing a train then catching the next one, bold ink, halftone, cream newsprint",
  },
  {
    id: "fantasy-gazette",
    title: "Fantasy gazette",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A fantasy newspaper front page: a dragon over a harbor, old letterpress, aged paper, engraved illustration, readable masthead",
  },
  {
    id: "bobblehead",
    title: "Bobblehead",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A collectible bobblehead of a product designer with a huge head, tiny laptop, painted vinyl, studio packshot",
  },
  {
    id: "infographic",
    title: "Infographic",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "Infographic poster on how a pour-over works, four steps, large type, sage diagrams, plenty of air, no cramped microcopy",
  },
  {
    id: "social-carousel",
    title: "Social carousel",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "IMAGE 1 of 4, a single 3:4 social-media carousel slide for a quiet habit app, one idea, large type, sage and cream, swipe-ready, no logos, no tiny unreadable type",
  },
  {
    id: "graphic-explainer",
    title: "Graphic explainer",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A minimalistic graphic explainer of how a pour-over works, three steps, thin lines, plenty of negative space, sage on cream, large sans type, no clutter",
  },
  {
    id: "flowchart",
    title: "Flowchart",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A clean flowchart of a signup to first win, rounded boxes, simple arrows, sage and ink on cream, generous spacing, readable labels, no tiny type",
  },
  {
    id: "cover-art",
    title: "Cover art",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "Original cover art for a quiet record, a lone figure on a pale road under a huge moon, oversized invented title type, ink and grain, no logos, no famous album copies",
  },
  {
    id: "renaissance-painting",
    title: "Renaissance painting",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "An original Renaissance oil painting of a maker at a sunlit workbench, linen, a ceramic cup, umber glaze, window light, museum panel, original composition, no famous painting copies",
  },
  {
    id: "accidental-renaissance",
    title: "Accidental Renaissance",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "An accidental Renaissance photograph of a person at a cafe in modern clothes, one hard window shaft of light, deep shadow, unposed, photoreal, looks like an old master by accident",
  },
  {
    id: "desk-glow-up",
    title: "Desk glow-up",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A cluttered desk restaged into a calm workstation, one lamp, oak, a plant, cable-free, late-afternoon glow",
  },
  {
    id: "film-strip",
    title: "Film strip",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A 35mm film strip of a weekend: market, rain, a dance, sprocket holes, slight color fade, light leaks",
  },
  {
    id: "tarot",
    title: "Tarot",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "An original tarot card, The Maker, a figure at a workbench with stars, gold foil edges, rich illustration, no copyrighted deck",
  },
  {
    id: "hyperreal-wall",
    title: "Hyperreal wall",
    aspect: "9:16",
    coverAspect: "9:16",
    prompt:
      "Hyperreal phone wallpaper of wet leaves after rain, every droplet sharp, dark forest green, no type",
  },
  {
    id: "eight-bit",
    title: "8-bit",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "An 8-bit game still of a tiny hero at a pixel dock, limited palette, CRT softness, title-safe composition",
  },
  {
    id: "football-figure",
    title: "Football figure",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A painted football figurine in mid-strike, turf base, collectible lighting, slight tilt-shift, no team trademarks",
  },
  {
    id: "landscape",
    title: "Landscape",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A wide landscape at blue hour, a lake, a single cabin light, large-format stillness",
  },
  {
    id: "marble-statue",
    title: "Marble statue",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A new marble statue of a runner at rest, museum gallery, skylight, contemporary classical",
  },
  {
    id: "hair-looks",
    title: "Hair looks",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A hairstyle board of one person in four looks: crop, wave, braid, slick, salon lighting, clean beauty editorial",
  },
  {
    id: "mini-me",
    title: "Mini-me",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A tiny stylized mini-me of a person standing on a desk beside a keyboard, oversized head, painted vinyl figure, collectible lighting",
  },
  {
    id: "manga-page",
    title: "Manga page",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A vertical manga page of a late train home, speed lines, screentone, Japanese comic paneling, black and white with one red accent, original characters",
  },
  {
    id: "fix-lighting",
    title: "Fix lighting",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "The same indoor portrait twice: left is dim mixed tungsten, right is corrected with even key light and clean whites, photoreal split",
  },
  {
    id: "enhance",
    title: "Enhance",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt:
      "A slightly soft travel photo of a harbor made razor-sharp: recovered texture in stone, richer color, no extra objects, photoreal enhance",
  },
  {
    id: "icon-set",
    title: "Icon set",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A graphic icon set of twelve line-and-fill symbols for a studio: camera, lamp, scissors, type, grid, leaf, consistent 2px stroke, sage on cream, not app icons",
  },
  {
    id: "ink-drawing",
    title: "Ink drawing",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A finished ink drawing of a seated figure, brush and dip pen, deep blacks, cream paper, life-drawing finish not a sketch",
  },
  {
    id: "room-makeover",
    title: "Room makeover",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "The same living room redesigned: left is dated and cluttered, right is a fresh makeover with oak, linen, and one olive chair, identical camera",
  },
  {
    id: "cartoon",
    title: "Cartoon",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "A bold cartoon still of a courier on a bike, thick ink, flat color, Saturday-morning energy, original character",
  },
  {
    id: "cinematic",
    title: "Cinematic",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A cinematic still, anamorphic widescreen, a figure at a rain-streaked window, teal and amber grade, shallow focus, film grain",
  },
  {
    id: "documentary",
    title: "Documentary",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A documentary still of a baker at 5am, available light, observational, unposed, 35mm reportage",
  },
  {
    id: "fashion",
    title: "Fashion",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A fashion lookbook still, linen coat mid-stride on a pale street, long lens, editorial posing, no logos",
  },
  {
    id: "editorial-still",
    title: "Editorial still",
    aspect: "4:3",
    coverAspect: "4:3",
    prompt: "A sunlit studio still of a ceramic cup, soft grain, editorial lighting",
  },
  {
    id: "night-restage",
    title: "Night restage",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt: "Same subject at a night market, neon bounce, wet pavement, cinematic",
  },
  {
    id: "black-and-white",
    title: "Black and white",
    aspect: "3:4",
    coverAspect: "3:4",
    prompt:
      "A black-and-white portrait, hard window light, deep silver tones, no color, museum print",
  },
  {
    id: "film-look",
    title: "Film",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A widescreen film still, 35mm motion-picture grain, a couple leaving a diner at dusk, gated highlights",
  },
  {
    id: "fifties-film",
    title: "50s film",
    aspect: "16:9",
    coverAspect: "16:9",
    prompt:
      "A 1950s film still, Technicolor street, chrome bumper, a woman in a coat turning back, period wardrobe, no trademarks",
  },
  {
    id: "meme",
    title: "Meme",
    aspect: "1:1",
    coverAspect: "1:1",
    prompt:
      "An original reaction still of a cat sitting at a tiny office desk, deadpan, internet-meme framing, no copyrighted captions or logos",
  },
] as const;

export function imagineInspirationTileClass(aspect: ImagineInspirationCoverAspect): string {
  if (aspect === "16:9") return "aspect-video";
  if (aspect === "9:16") return "aspect-[9/16]";
  if (aspect === "4:3") return "aspect-[4/3]";
  if (aspect === "3:4") return "aspect-[3/4]";
  return "aspect-square";
}
/** Match local template names and descriptions without sending search text anywhere. */
export function filterImagineInspirationTemplates(templates: readonly ImagineInspirationTemplate[], query: string): readonly ImagineInspirationTemplate[] {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return templates;
  return templates.filter(template => {
    const text = `${template.title} ${template.id.replace(/[-_]/g, " ")} ${template.prompt}`.toLowerCase();
    return terms.every(term => text.includes(term));
  });
}

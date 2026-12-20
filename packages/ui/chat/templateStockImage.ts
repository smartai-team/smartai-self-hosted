const covers: Record<string, string> = {
  "company-website": "desk-glow-up", "mobile-app": "app-mock",
  "mobile-app-landing": "app-icons", ecommerce: "shop-stills",
  "real-estate": "interior-study", portfolio: "moodboard",
  restaurant: "recipe-cards", "hotel-hospitality": "room-makeover",
  construction: "blueprint", "photography-art": "landscape",
  "artist-page": "cover-art", "travel-itinerary": "wanderlust",
  "event-conference": "disco-night", community: "social-carousel",
  blog: "editorial-still", newsletter: "editorial-poster",
};
export function templateStockImage(id: string) {
  return covers[id] ? "/brand/imagine/inspiration/" + covers[id] + ".png" : undefined;
}

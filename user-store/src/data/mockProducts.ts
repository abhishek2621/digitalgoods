/**
 * ============================================================================
 * FILE: src/data/mockProducts.ts
 * PURPOSE: Static catalog dataset for individual digital products, including
 *          pricing, specs, file trees, and auto-generated editorial setup guides.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, removing, or editing product listings, prices, badges, or media paths
 * - Customizing category-level fallback editorial setup copy in buildEditorialGuide
 *
 * DO NOT MODIFY HERE FOR:
 * - Multi-pack bundles (see src/data/mockBundles.ts)
 * - Live API catalog fetching/filtering logic (see src/services/catalogService.ts)
 * ============================================================================
 */
import type { Product, ProductEditorialGuide } from "@/types/store";

type RawProduct = Omit<Product, "editorialGuide"> & {
  editorialGuide?: ProductEditorialGuide;
};

// [CONFIG]: Catalog product schema — add new Product objects to RAW_PRODUCTS to publish items
const RAW_PRODUCTS: RawProduct[] = [
  {
    id: "prod-aether-vrm",
    slug: "aether-cyber-vrm-avatar-studio",
    title: "Aether Cyber VRM Avatar Studio",
    tagline:
      "Production-ready 3D stylized avatar with 48 expression blendshapes, VRM 1.0 rig, and Blender source.",
    category: "digital-avatars",
    badge: "3D / VRM",
    // [CONFIG]: Merchandising flags controlling Hero spotlight, Bestsellers tab, and Freebies tab
    isFeatured: true,
    isBestseller: true,
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    // [CONFIG]: Base Personal prices in USD/INR plus Commercial license tier multiplier
    pricing: {
      usd: 39,
      inr: 3299,
      commercialMultiplier: 1.8,
      compareAtUsd: 59,
      compareAtInr: 4999,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".VRM", ".BLEND", ".FBX", ".PNG"],
      fileCountAndSize: "48 Files · 1.24 GB",
      updatedAt: "Dec 2026",
      compatibility: "Blender 4.x, Unity, VSeeFace",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 340,
      rating: 4.9,
      reviewsCount: 64,
    },
    summary30Sec: [
      "Building a clean, expressive 3D avatar from scratch takes weeks of topology, rigging, and facial blendshape tuning. Most marketplace models break during live tracking or clip through outfits.",
      "Aether Cyber VRM ships pre-rigged with 48 ARKit facial blendshapes, modular streetwear layers, and clean 4K PBR textures so you can stream, animate, or drop straight into Unity on day one.",
    ],
    whatsIncluded: [
      "Fully rigged VRM 1.0 character ready for VSeeFace, Warudo, and VRChat.",
      "Clean Blender 4.2 source file with organized bone collections and shader nodes.",
      "48 ARKit + viseme blendshapes tested for low-latency facial tracking.",
      "3 swappable outfit presets + 6 studio lighting scenes for instant renders.",
    ],
    fileTree: [
      {
        folder: "01_VRM_Ready/",
        files: ["aether-v1.2.vrm", "aether-lite-quest.vrm"],
      },
      {
        folder: "02_Blender_Source/",
        files: ["aether-master-rig.blend", "studio-render-stage.blend"],
      },
      {
        folder: "03_Textures_4K/",
        files: ["skin-albedo-4k.png", "jacket-roughness.png", "visor-emissive.png"],
      },
    ],
    editorialGuide: {
      readTimeLabel: "4 min read · Setup Guide",
      whyItMattersHeading: "Why Creators Ship Faster with Pre-Rigged VRM Avatars",
      whyItMattersBody: [
        "Most 3D characters sold online look great in static renders but break the moment you attach live webcam tracking or export to Unity. Hair clips into collars, eye blinks lag, and shaders flatten out under OBS lighting.",
        "Aether Cyber VRM was engineered specifically for working streamers, VTubers, and interactive brand mascots. Every joint weight, SpringBone physics collider, and ARKit blendshape is pre-calibrated so you spend your time creating content — not debugging topology.",
      ],
      useCases: [
        "YouTube & Twitch VTubing",
        "AI Brand Mascot Videos",
        "Unity / Unreal Interactive Scenes",
        "4K Channel Banners & Thumbnails",
      ],
      setupHeading: "How to Setup & Use Aether in 5 Minutes",
      setupIntro:
        "Follow these three steps after downloading the encrypted archive from your Library:",
      setupSteps: [
        {
          stepNumber: "01",
          title: "Extract & Pick Your Target File",
          description:
            "Unzip the archive and open 01_VRM_Ready/. Use aether-v1.2.vrm for desktop streaming (VSeeFace / Warudo) or aether-lite-quest.vrm for mobile/VR.",
          snippetOrFile: "01_VRM_Ready/aether-v1.2.vrm",
          proTip:
            "Keep the included Textures folder in the same parent directory when opening the .blend source.",
        },
        {
          stepNumber: "02",
          title: "Connect Webcam or iPhone Face Tracking",
          description:
            "Load the .vrm file in VSeeFace, Warudo, or VTube Studio 3D bridge. All 48 ARKit facial blendshapes map automatically with zero manual bone binding.",
          snippetOrFile: "Settings → ARKit Blendshapes: Auto-Map",
        },
        {
          stepNumber: "03",
          title: "Customize Colors & Render 4K Thumbnails",
          description:
            "Open studio-render-stage.blend in Blender 4.x to swap jacket emissive colors or render transparent 4K character PNGs for your thumbnails.",
          snippetOrFile: "02_Blender_Source/studio-render-stage.blend",
          proTip:
            "Switch to Cycles GPU render with Transparent Film enabled for instant overlay exports.",
        },
      ],
    },
    previewMedia: {
      thumbnailUrl: "/images/products/aether-vrm-avatar.svg",
      galleryUrls: [
        "/images/products/aether-vrm-avatar.svg",
        "/images/hero/featured-drop.svg",
      ],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Included Files & Folder Architecture",
        summary:
          "Every asset is organized into clean, versioned folders with zero broken texture links.",
        checklist: [
          "Import aether-v1.2.vrm directly into VSeeFace or Unity.",
          "Open aether-master-rig.blend to customize colors and outfits.",
          "Export transparent 4K renders using studio-render-stage.blend.",
        ],
        highlightedFiles: ["aether-v1.2.vrm", "aether-master-rig.blend", "README-Setup.pdf"],
      },
      {
        id: "license-rights",
        stepNumber: "02",
        title: "Commercial & Streaming Rights",
        summary:
          "Use Aether across monetized YouTube, Twitch, social reels, and brand campaigns.",
        checklist: [
          "Personal tier covers non-monetized streams and profile content.",
          "Commercial tier unlocks monetized channels and paid client deliverables.",
          "Raw .blend and .vrm source files may not be resold or redistributed.",
        ],
      },
      {
        id: "quick-setup",
        stepNumber: "03",
        title: "5-Minute Tracking & Render Setup",
        summary:
          "Step-by-step quickstart guide included inside the encrypted zip package.",
        checklist: [
          "Verify VRM SpringBone physics presets in Unity 2022 LTS or newer.",
          "Load included camera presets for instant 16:9 and 9:16 thumbnails.",
        ],
      },
    ],
  },
  {
    id: "prod-ai-persona-kit",
    slug: "studio-ai-influencer-persona-kit",
    title: "Studio AI Influencer Persona Kit",
    tagline:
      "120 consistent multi-angle character sheets, pose grids, and Flux/Midjourney seed recipes.",
    category: "digital-avatars",
    badge: "AI Persona",
    isBestseller: true,
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 29,
      inr: 2499,
      commercialMultiplier: 1.8,
      compareAtUsd: 45,
      compareAtInr: 3799,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".PNG", ".JSON", ".MD"],
      fileCountAndSize: "120 Sheets · 860 MB",
      updatedAt: "Dec 2026",
      compatibility: "Flux, Midjourney v6+, ComfyUI",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 285,
      rating: 4.8,
      reviewsCount: 49,
    },
    summary30Sec: [
      "Keeping facial identity consistent across Reels, carousels, and thumbnails is the hardest bottleneck in AI avatar creation.",
      "This kit gives you 120 clean character reference sheets, lighting presets, and structured prompt templates built for repeatable commercial branding.",
    ],
    whatsIncluded: [
      "6 distinct persona archetypes with 20 consistent angles and expressions each.",
      "Copy-paste prompt blocks for studio, lifestyle, and editorial portrait lighting.",
      "ComfyUI IP-Adapter reference workflow JSON included.",
    ],
    fileTree: [
      {
        folder: "01_Reference_Sheets/",
        files: ["persona-01-front-side.png", "persona-02-expressions.png"],
      },
      {
        folder: "02_Prompt_Recipes/",
        files: ["lighting-prompts.md", "comfy-consistency-flow.json"],
      },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/ai-persona-kit.svg",
      galleryUrls: ["/images/products/ai-persona-kit.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Reference Sheets & Prompt Library",
        summary: "Structured high-res sheets engineered for identity locking.",
        checklist: [
          "Drop PNG sheets into Flux/Midjourney character reference slot.",
          "Customize wardrobe and backdrop tokens from lighting-prompts.md.",
        ],
        highlightedFiles: ["lighting-prompts.md", "comfy-consistency-flow.json"],
      },
    ],
  },
  {
    id: "prod-kuro-cyber-rig",
    slug: "kuro-stylized-3d-character-rig",
    title: "Kuro Stylized 3D Character Rig",
    tagline:
      "Clean low-poly cyberpunk character rig with modular techwear props and UE5/Unity ready meshes.",
    category: "digital-avatars",
    badge: "Blender + UE5",
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 34,
      inr: 2899,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".BLEND", ".FBX", ".GLB"],
      fileCountAndSize: "32 Files · 690 MB",
      updatedAt: "Nov 2026",
      compatibility: "Blender, Unreal 5, Unity",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 164,
      rating: 4.9,
      reviewsCount: 31,
    },
    summary30Sec: [
      "Game-ready topology meets clean stylized silhouette design. Kuro is optimized for real-time engines without sacrificing close-up material detail.",
    ],
    whatsIncluded: [
      "24k tris optimized mesh with clean UV layout.",
      "IK/FK switchable control rig + 12 starter pose presets.",
      "GLB export ready for Three.js and web avatar embeds.",
    ],
    fileTree: [
      { folder: "01_Meshes/", files: ["kuro-rig.blend", "kuro-web.glb"] },
      { folder: "02_Textures/", files: ["kuro-pbr-pack.zip"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/kuro-cyber-rig.svg",
      galleryUrls: ["/images/products/kuro-cyber-rig.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Rig Controls & Web GLB",
        summary: "Tested across Blender, Unreal Engine 5.4, and React Three Fiber.",
        checklist: [
          "Toggle visor glow and techwear props via rig custom properties.",
        ],
        highlightedFiles: ["kuro-rig.blend", "kuro-web.glb"],
      },
    ],
  },
  {
    id: "prod-starter-avatar-free",
    slug: "minimalist-creator-avatar-starter",
    title: "Minimalist Creator Avatar Starter",
    tagline:
      "Free 8-piece modular avatar pack in high-res transparent PNGs so you can test our file quality.",
    category: "digital-avatars",
    badge: "Free Sample",
    isFree: true,
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 0,
      inr: 0,
      commercialMultiplier: 1,
    },
    specs: {
      licenseSummary: "Personal Use Included",
      fileFormats: [".PNG", ".FIG"],
      fileCountAndSize: "8 Files · 48 MB",
      updatedAt: "Dec 2026",
      compatibility: "Figma, Canva, Photoshop",
      deliveryMethod: "Instant Free Download",
    },
    stats: {
      buyersCount: 1240,
      rating: 4.9,
      reviewsCount: 112,
    },
    summary30Sec: [
      "Want to inspect our asset organization, resolution, and license clarity before buying a full pack? Download this free starter kit directly into your library.",
    ],
    whatsIncluded: [
      "8 crisp 2048x2048 transparent avatar renders.",
      "1 Figma profile frame template for X, YouTube, and Discord.",
    ],
    fileTree: [
      { folder: "01_Starter_Avatars/", files: ["avatar-01.png", "avatar-02.png", "profile-frames.fig"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/starter-avatar-free.svg",
      galleryUrls: ["/images/products/starter-avatar-free.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "What You Get Free",
        summary: "Zero card required — unlocks straight inside My Library.",
        checklist: ["Use across personal social profiles and portfolio mockups."],
        highlightedFiles: ["profile-frames.fig"],
      },
    ],
  },
  {
    id: "prod-obsidian-icons",
    slug: "obsidian-3d-glass-icon-pack",
    title: "Obsidian 3D Glass Icon Pack",
    tagline:
      "120 bespoke dark-mode frosted glass icons in 4K transparent PNG, Figma components, and Blender.",
    category: "graphics-kits",
    badge: "120 Icons",
    isBestseller: true,
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 24,
      inr: 1999,
      commercialMultiplier: 1.8,
      compareAtUsd: 38,
      compareAtInr: 3199,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".PNG", ".FIG", ".BLEND"],
      fileCountAndSize: "120 Icons · 640 MB",
      updatedAt: "Dec 2026",
      compatibility: "Figma, Framer, Next.js, Blender",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 418,
      rating: 4.9,
      reviewsCount: 78,
    },
    summary30Sec: [
      "Generic flat icons make premium AI and SaaS landing pages look dated. Obsidian Glass Icons add sculptural depth while keeping warm dark-mode contrast clean.",
    ],
    whatsIncluded: [
      "120 high-res 2048px PNGs in 2 lighting angles (front + isometric).",
      "Organized Figma component library with search-ready naming.",
      "Master Blender glass shader file for custom colors.",
    ],
    fileTree: [
      { folder: "01_PNG_4K/", files: ["ai-spark.png", "vault-shield.png", "wallet-card.png"] },
      { folder: "02_Figma_Library/", files: ["obsidian-icons-v2.fig"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/obsidian-glass-icons.svg",
      galleryUrls: ["/images/products/obsidian-glass-icons.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Icon Categories Included",
        summary: "AI, Fintech, Security, E-commerce, Cloud, and Creator tools.",
        checklist: ["Drop PNGs straight into React/Next.js or Framer projects."],
        highlightedFiles: ["obsidian-icons-v2.fig"],
      },
    ],
  },
  {
    id: "prod-creator-brand-os",
    slug: "creator-brand-and-thumbnail-os",
    title: "Creator Brand & Thumbnail OS",
    tagline:
      "60 high-CTR YouTube thumbnail layouts, carousel grids, and brand identity boards for Canva & Figma.",
    category: "graphics-kits",
    badge: "Canva + Figma",
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 19,
      inr: 1599,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".FIG", ".PSD", "Canva Link"],
      fileCountAndSize: "60 Templates · 410 MB",
      updatedAt: "Nov 2026",
      compatibility: "Figma, Canva Pro/Free, Photoshop",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 209,
      rating: 4.8,
      reviewsCount: 38,
    },
    summary30Sec: [
      "Consistent visual packaging separates top creators from hobby channels. Ship polished thumbnails and launch graphics in under 10 minutes.",
    ],
    whatsIncluded: [
      "30 YouTube & Podcast thumbnail templates.",
      "20 Instagram / LinkedIn editorial carousel layouts.",
      "10 brand guideline & media kit slides.",
    ],
    fileTree: [
      { folder: "01_Templates/", files: ["thumbnails-master.fig", "canva-access-links.pdf"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/creator-brand-os.svg",
      galleryUrls: ["/images/products/creator-brand-os.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "One-Click Canva & Figma Editing",
        summary: "Uses free Google Fonts with clean auto-layout grids.",
        checklist: ["Duplicate template link or import .fig directly into Figma."],
        highlightedFiles: ["thumbnails-master.fig", "canva-access-links.pdf"],
      },
    ],
  },
  {
    id: "prod-noir-grain-overlays",
    slug: "noir-film-grain-and-gradient-overlays",
    title: "Noir Film Grain & Gradient Overlays",
    tagline:
      "65 organic 4K film grains, light leaks, and warm editorial gradient backdrops for web & motion.",
    category: "graphics-kits",
    badge: "4K Textures",
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 15,
      inr: 1299,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".PNG", ".JPG", ".CUBE"],
      fileCountAndSize: "65 Assets · 980 MB",
      updatedAt: "Oct 2026",
      compatibility: "Figma, Premiere, DaVinci, Web CSS",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 156,
      rating: 4.7,
      reviewsCount: 24,
    },
    summary30Sec: [
      "Give flat digital graphics tactile warmth and atmospheric depth without heavy rendering plugins.",
    ],
    whatsIncluded: [
      "35 high-res 4K dark editorial gradient backdrops.",
      "20 subtle film grain PNG overlays + 10 warm color LUTs.",
    ],
    fileTree: [
      { folder: "01_Gradients_4K/", files: ["warm-obsidian-01.jpg", "twilight-sage-04.jpg"] },
      { folder: "02_Film_LUTs/", files: ["editorial-warm.cube"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/noir-grain-overlays.svg",
      galleryUrls: ["/images/products/noir-grain-overlays.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Web & Video Ready",
        summary: "Compressed WebP versions included alongside uncompressed 4K masters.",
        checklist: ["Drop straight into hero backgrounds or video adjustment layers."],
      },
    ],
  },
  {
    id: "prod-editorial-store-kit",
    slug: "kroma-editorial-storefront-ui-kit",
    title: "Kroma Editorial Storefront UI Kit",
    tagline:
      "48 dark-mode Figma screens and Next.js Tailwind components built for high-converting digital stores.",
    category: "ui-templates",
    badge: "Figma + Next.js",
    isBestseller: true,
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 49,
      inr: 4199,
      commercialMultiplier: 1.9,
      compareAtUsd: 79,
      compareAtInr: 6499,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".FIG", ".TSX", ".CSS"],
      fileCountAndSize: "48 Screens · 210 MB",
      updatedAt: "Dec 2026",
      compatibility: "Figma, Next.js 16, Tailwind v4",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 294,
      rating: 5.0,
      reviewsCount: 52,
    },
    summary30Sec: [
      "Skip generic Shopify themes. This editorial storefront kit pairs warm-dark minimalism with high-trust product breakdown pages and floating glass navigation.",
    ],
    whatsIncluded: [
      "48 responsive Figma screens (Desktop + Mobile) using Variables.",
      "Reusable Tailwind CSS token stylesheet + React component starter.",
      "Checkout, Digital Library, and License Modal flows included.",
    ],
    fileTree: [
      { folder: "01_Figma_Design/", files: ["kroma-storefront-ui.fig"] },
      { folder: "02_Nextjs_Starter/", files: ["tokens.css", "components-kit.zip"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/editorial-store-kit.svg",
      galleryUrls: ["/images/products/editorial-store-kit.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Design Tokens & Components",
        summary: "Dark & Light modes mapped 1:1 between Figma Variables and CSS tokens.",
        checklist: ["Import kroma-storefront-ui.fig and customize brand variables in 2 clicks."],
        highlightedFiles: ["kroma-storefront-ui.fig", "tokens.css"],
      },
    ],
  },
  {
    id: "prod-bento-saas-next",
    slug: "bento-saas-dashboard-nextjs-kit",
    title: "Bento SaaS Dashboard Next.js Kit",
    tagline:
      "Production TypeScript dashboard sections, pricing tables, and billing UI built with Tailwind CSS.",
    category: "ui-templates",
    badge: "Next.js + TS",
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 59,
      inr: 4999,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".TSX", ".TS", ".CSS"],
      fileCountAndSize: "36 Blocks · 85 MB",
      updatedAt: "Dec 2026",
      compatibility: "Next.js 15/16, React 19, Tailwind",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 198,
      rating: 4.9,
      reviewsCount: 36,
    },
    summary30Sec: [
      "Launch clean SaaS client portals and analytics views without spending weeks wiring tables, filters, and dark-mode states.",
    ],
    whatsIncluded: [
      "36 typed React + Tailwind UI blocks.",
      "Accessible modals, drawers, and keyboard-first search palette.",
    ],
    fileTree: [
      { folder: "01_Blocks/", files: ["bento-analytics.tsx", "billing-cards.tsx"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/bento-saas-next.svg",
      galleryUrls: ["/images/products/bento-saas-next.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Copy-Paste React Blocks",
        summary: "Zero bloated UI dependencies — pure Tailwind + Lucide icons.",
        checklist: ["Copy individual blocks directly into your App Router project."],
      },
    ],
  },
  {
    id: "prod-framer-studio-folio",
    slug: "framer-studio-portfolio-system",
    title: "Framer Studio Portfolio System",
    tagline:
      "Sleek agency & digital creator portfolio template in Framer with CMS case studies and store links.",
    category: "ui-templates",
    badge: "Framer Remix",
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 35,
      inr: 2999,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: ["Framer Remix", ".FIG"],
      fileCountAndSize: "14 Pages · 120 MB",
      updatedAt: "Nov 2026",
      compatibility: "Framer Web, Figma",
      deliveryMethod: "Instant Remix + Zip",
    },
    stats: {
      buyersCount: 132,
      rating: 4.8,
      reviewsCount: 22,
    },
    summary30Sec: [
      "Built for designers, AI studios, and solo founders who need a calm, authoritative portfolio live in one afternoon.",
    ],
    whatsIncluded: [
      "1-click Framer remix link + matching Figma design file.",
      "CMS collections for case studies, digital drops, and testimonials.",
    ],
    fileTree: [
      { folder: "01_Remix_Guide/", files: ["framer-remix-access.pdf", "portfolio-design.fig"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/framer-studio-folio.svg",
      galleryUrls: ["/images/products/framer-studio-folio.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Framer CMS Pre-Wired",
        summary: "Responsive breakpoints tuned across desktop, tablet, and mobile.",
        checklist: ["Click remix link and publish straight to your custom domain."],
      },
    ],
  },
  {
    id: "prod-prompt-character-engine",
    slug: "consistent-ai-character-prompt-engine",
    title: "Consistent AI Character Prompt Engine",
    tagline:
      "Structured prompt framework + 85 style modifiers for consistent avatars, lighting, and 3D art.",
    category: "ai-systems",
    badge: "Prompt System",
    isBestseller: true,
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 22,
      inr: 1799,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".MD", ".JSON", "Notion"],
      fileCountAndSize: "85 Modules · 35 MB",
      updatedAt: "Dec 2026",
      compatibility: "Midjourney, Flux, GPT Image",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 312,
      rating: 4.9,
      reviewsCount: 57,
    },
    summary30Sec: [
      "Stop wasting credits on random outputs. Use modular camera, lens, material, and lighting tokens that produce studio-grade visuals consistently.",
    ],
    whatsIncluded: [
      "85 categorized visual modifier tokens (glass, clay, cyber, editorial).",
      "JSON prompt builder dictionary + Notion database link.",
    ],
    fileTree: [
      { folder: "01_Prompt_Engine/", files: ["modifier-library.json", "avatar-recipes.md"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/prompt-character-engine.svg",
      galleryUrls: ["/images/products/prompt-character-engine.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Modular Token Architecture",
        summary: "Combine subject + lighting + lens + finish tokens cleanly.",
        checklist: ["Copy JSON presets or duplicate the included Notion prompt vault."],
        highlightedFiles: ["modifier-library.json", "avatar-recipes.md"],
      },
    ],
  },
  {
    id: "prod-notion-creator-vault",
    slug: "notion-solopreneur-digital-store-os",
    title: "Notion Solopreneur Digital Store OS",
    tagline:
      "All-in-one Notion workspace to plan digital drops, track USD/INR revenue, licenses, and content.",
    category: "ai-systems",
    badge: "Notion OS",
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 19,
      inr: 1499,
      commercialMultiplier: 1.7,
    },
    specs: {
      licenseSummary: "Personal & Team",
      fileFormats: ["Notion", ".CSV", ".MD"],
      fileCountAndSize: "12 Databases · 18 MB",
      updatedAt: "Dec 2026",
      compatibility: "Notion Free & Plus",
      deliveryMethod: "Instant Duplicate Link",
    },
    stats: {
      buyersCount: 187,
      rating: 4.8,
      reviewsCount: 29,
    },
    summary30Sec: [
      "Run your entire digital product studio from one clean Notion hub — product roadmap, launch checklists, asset inventory, and dual-currency sales tracking.",
    ],
    whatsIncluded: [
      "Product Launch Pipeline & Asset Inventory databases.",
      "Revenue tracker with USD & INR summary views.",
      "Launch day email & social promo checklist.",
    ],
    fileTree: [
      { folder: "01_Notion_OS/", files: ["duplicate-workspace-link.pdf", "launch-checklist.md"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/notion-creator-vault.svg",
      galleryUrls: ["/images/products/notion-creator-vault.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Duplicate & Start in 60 Seconds",
        summary: "Works seamlessly on Notion Free plan with zero paid plugins.",
        checklist: ["Click duplicate link inside the PDF and customize your currency view."],
      },
    ],
  },
  {
    id: "prod-vespera-vtuber",
    slug: "vespera-cyberpunk-vtuber-avatar",
    title: "Vespera Cyberpunk VTuber Avatar",
    tagline:
      "Modular neon cyber avatar with 52 ARKit facial expressions, toggleable visor, and VRM + Live2D export.",
    category: "digital-avatars",
    badge: "VRM + Live2D",
    isBestseller: true,
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 44,
      inr: 3699,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".VRM", ".MOC3", ".BLEND"],
      fileCountAndSize: "56 Files · 1.4 GB",
      updatedAt: "Dec 2026",
      compatibility: "VSeeFace, VTube Studio, Blender",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 274,
      rating: 4.9,
      reviewsCount: 44,
    },
    summary30Sec: [
      "Stand out on Twitch, YouTube, and Kick with a reactive neon-cyber VTuber model tuned for crisp low-latency facial tracking out of the box.",
    ],
    whatsIncluded: [
      "52 ARKit + toggleable emotion presets (glow eyes, holographic visor).",
      "Both 3D VRM 1.0 and 2D Live2D layered source packages.",
      "OBS transparent capture preset guide.",
    ],
    fileTree: [
      { folder: "01_VRM_Model/", files: ["vespera-v2.vrm", "visor-toggle-preset.json"] },
      { folder: "02_Live2D_Package/", files: ["vespera-live2d.moc3"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/vespera-vtuber.svg",
      galleryUrls: ["/images/products/vespera-vtuber.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "3D VRM & 2D Live2D Included",
        summary: "Pick whichever pipeline fits your stream setup without re-rigging.",
        checklist: [
          "Import vespera-v2.vrm into VSeeFace or Warudo.",
          "Bind hotkeys 1–5 for instant visor and expression toggles.",
        ],
        highlightedFiles: ["vespera-v2.vrm", "vespera-live2d.moc3"],
      },
    ],
  },
  {
    id: "prod-kinetic-motion",
    slug: "kinetic-reels-and-stream-motion-pack",
    title: "Kinetic Reels & Stream Motion Pack",
    tagline:
      "90 animated 4K alpha lower thirds, sleek HUD transitions, and SFX risers for Premiere, DaVinci & CapCut.",
    category: "graphics-kits",
    badge: "4K Motion",
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 28,
      inr: 2399,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".MOV", ".MOGRT", ".WAV"],
      fileCountAndSize: "90 Clips · 1.6 GB",
      updatedAt: "Dec 2026",
      compatibility: "Premiere Pro, DaVinci, CapCut",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 238,
      rating: 4.8,
      reviewsCount: 39,
    },
    summary30Sec: [
      "Upgrade talking-head videos, tech reviews, and Reels with crisp ProRes 4444 transparent overlays and tactile sound effects.",
    ],
    whatsIncluded: [
      "45 minimal glass lower thirds & callout titles.",
      "25 whip/glitch HUD transitions + 20 crisp WAV whooshes.",
    ],
    fileTree: [
      { folder: "01_Alpha_Overlays/", files: ["lower-third-glass-01.mov", "hud-callout.mogrt"] },
      { folder: "02_SFX_Pack/", files: ["subtle-ui-click.wav"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/kinetic-motion-pack.svg",
      galleryUrls: ["/images/products/kinetic-motion-pack.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Drag-and-Drop Overlays",
        summary: "Pre-keyed ProRes alpha channels work in every major editor.",
        checklist: ["Drop .mov files onto track V2 above your footage."],
        highlightedFiles: ["lower-third-glass-01.mov", "hud-callout.mogrt"],
      },
    ],
  },
  {
    id: "prod-chroma-meshes",
    slug: "chroma-3d-abstract-mesh-wallpapers",
    title: "Chroma 3D Abstract Mesh Wallpapers",
    tagline:
      "50 tactile 6K iridescent 3D mesh gradients and sculptural studio backdrops for web heroes & mockups.",
    category: "graphics-kits",
    badge: "6K Backdrops",
    creator: {
      name: "Aria Vance",
      avatarUrl: "/images/creators/creator-aria.svg",
      verified: true,
    },
    pricing: {
      usd: 16,
      inr: 1399,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".PNG", ".WEBP", ".BLEND"],
      fileCountAndSize: "50 Files · 740 MB",
      updatedAt: "Dec 2026",
      compatibility: "Figma, Web, Framer, Blender",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 192,
      rating: 4.9,
      reviewsCount: 28,
    },
    summary30Sec: [
      "Give product mockups, hero banners, and Pitch decks velvety 3D studio lighting without rendering shaders yourself.",
    ],
    whatsIncluded: [
      "50 uncompressed 6K PNGs + lightweight WebP web versions.",
      "5 editable Blender lighting scenes.",
    ],
    fileTree: [
      { folder: "01_6K_PNG/", files: ["chroma-obsidian-01.png", "chroma-rose-08.png"] },
      { folder: "02_Blender/", files: ["mesh-studio.blend"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/chroma-3d-meshes.svg",
      galleryUrls: ["/images/products/chroma-3d-meshes.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Web & Print Ready",
        summary: "Includes pre-compressed WebP files for instant page loads.",
        checklist: ["Use 6K PNGs for mockups and WebP for hero backgrounds."],
      },
    ],
  },
  {
    id: "prod-ai-saas-landing",
    slug: "linear-style-ai-saas-landing-kit",
    title: "Linear-Style AI SaaS Landing Kit",
    tagline:
      "24 dark-mode AI product landing sections, pricing matrices, and interactive bento cards in Next.js + Figma.",
    category: "ui-templates",
    badge: "Next.js + Figma",
    isBestseller: true,
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 45,
      inr: 3799,
      commercialMultiplier: 1.9,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".TSX", ".FIG", ".CSS"],
      fileCountAndSize: "24 Sections · 115 MB",
      updatedAt: "Dec 2026",
      compatibility: "Next.js 16, Tailwind v4, Figma",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 261,
      rating: 4.9,
      reviewsCount: 47,
    },
    summary30Sec: [
      "Launch an authoritative AI tool landing page with specular borders, crisp bento layouts, and interactive pricing switches in hours.",
    ],
    whatsIncluded: [
      "24 responsive Next.js TypeScript sections.",
      "Matching Figma component library with Dark Mode tokens.",
    ],
    fileTree: [
      { folder: "01_Nextjs_Sections/", files: ["hero-bento.tsx", "pricing-matrix.tsx"] },
      { folder: "02_Figma/", files: ["ai-saas-kit.fig"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/ai-saas-landing.svg",
      galleryUrls: ["/images/products/ai-saas-landing.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Zero-Bloat Components",
        summary: "Built on clean Tailwind v4 tokens and accessible semantics.",
        checklist: ["Copy sections straight into your App Router project."],
        highlightedFiles: ["hero-bento.tsx", "ai-saas-kit.fig"],
      },
    ],
  },
  {
    id: "prod-automation-vault",
    slug: "n8n-and-make-creator-automation-vault",
    title: "n8n & Make Creator Automation Vault",
    tagline:
      "18 plug-and-play workflow blueprints for AI content repurposing, order webhooks, and invoice automation.",
    category: "ai-systems",
    badge: "18 Workflows",
    creator: {
      name: "Dev Malik",
      avatarUrl: "/images/creators/creator-dev.svg",
      verified: true,
    },
    pricing: {
      usd: 32,
      inr: 2699,
      commercialMultiplier: 1.8,
    },
    specs: {
      licenseSummary: "Personal & Commercial",
      fileFormats: [".JSON", ".MD", "Make Blueprint"],
      fileCountAndSize: "18 Flows · 28 MB",
      updatedAt: "Dec 2026",
      compatibility: "n8n, Make.com, OpenAI / Gemini",
      deliveryMethod: "Instant Secure Zip",
    },
    stats: {
      buyersCount: 215,
      rating: 4.9,
      reviewsCount: 34,
    },
    summary30Sec: [
      "Automate repetitive store and content ops — from summarizing long videos into X threads to sending license receipts automatically.",
    ],
    whatsIncluded: [
      "18 documented JSON workflows ready to import into n8n or Make.",
      "Webhook security & API rate-limit setup notes.",
    ],
    fileTree: [
      { folder: "01_n8n_Workflows/", files: ["digital-order-fulfillment.json", "content-repurposer.json"] },
    ],
    previewMedia: {
      thumbnailUrl: "/images/products/automation-vault.svg",
      galleryUrls: ["/images/products/automation-vault.svg"],
    },
    sections: [
      {
        id: "included-files",
        stepNumber: "01",
        title: "Import JSON & Connect Keys",
        summary: "Every node includes inline sticky notes explaining credentials.",
        checklist: ["Import any .json file into n8n and map your API keys."],
        highlightedFiles: ["digital-order-fulfillment.json"],
      },
    ],
  },
];

function buildEditorialGuide(raw: RawProduct): ProductEditorialGuide {
  if (raw.editorialGuide) return raw.editorialGuide;

  const primaryFile =
    raw.fileTree[0]?.files[0] ?? `${raw.slug}-starter-pack.zip`;
  const primaryFolder = raw.fileTree[0]?.folder ?? "01_Assets/";
  const primaryFormat = raw.specs.fileFormats[0] ?? "Source File";

  const categoryCopy: Record<
    Product["category"],
    { why: string[]; useCases: string[]; tip: string }
  > = {
    "digital-avatars": {
      why: [
        `Consistent visual identity is what makes viewers recognize a creator or digital brand in less than half a second. ${raw.title} gives you production-tested proportions, clean lighting, and ready-to-use formats without hiring a 3D studio.`,
        `Instead of spending weeks tweaking rigs or re-rolling inconsistent AI prompts, you start with a cohesive asset library designed for ${raw.specs.compatibility}.`,
      ],
      useCases: [
        "Creator Profile & Channel Branding",
        "AI Influencer & Storytelling Reels",
        "Stream Overlays & Mascots",
        "Client Pitch Mockups",
      ],
      tip: "Duplicate the master source file before editing so you always keep a clean backup.",
    },
    "graphics-kits": {
      why: [
        `High-converting landing pages, YouTube thumbnails, and social carousels rely on crisp visual hierarchy and tactile depth. ${raw.title} eliminates blank-canvas syndrome with cohesive ${primaryFormat} components.`,
        `Every element is exported at crisp resolution and organized by category so designers and solo founders can ship launch visuals in minutes.`,
      ],
      useCases: [
        "SaaS & Storefront Landing Pages",
        "High-CTR YouTube Thumbnails",
        "X / LinkedIn Launch Carousels",
        "Client Brand Guidelines",
      ],
      tip: "Use the included layered master templates to match your exact brand accent colors in two clicks.",
    },
    "ui-templates": {
      why: [
        `Shipping a product fast means focusing on your unique business logic instead of rebuilding buttons, cards, grids, and responsive layouts from scratch. ${raw.title} gives you a clean, opinionated foundation built for ${raw.specs.compatibility}.`,
        `Every spacing scale, dark-mode contrast token, and component state is pre-tuned so your product feels trustworthy from day one.`,
      ],
      useCases: [
        "Digital Product Storefronts",
        "SaaS MVPs & Client Dashboards",
        "Studio & Agency Portfolios",
        "High-Ticket Freelance Builds",
      ],
      tip: "Update the root CSS/Figma design tokens first so your brand palette propagates globally.",
    },
    "ai-systems": {
      why: [
        `Random prompts and scattered spreadsheets burn hours and produce inconsistent output. ${raw.title} turns repeatable creative and operational workflows into a structured system built for ${raw.specs.compatibility}.`,
        `You get battle-tested templates, modular modifiers, and clear checklists that scale from solo projects to agency retainers.`,
      ],
      useCases: [
        "Repeatable AI Visual Production",
        "Solo Creator Store Operations",
        "Client Workflow Automation",
        "Team SOPs & Prompt Vaults",
      ],
      tip: "Start with one preset baseline first, verify your output, then layer style modifiers gradually.",
    },
  };

  const preset = categoryCopy[raw.category];

  return {
    readTimeLabel: "3 min read · Setup Guide",
    whyItMattersHeading: `Why ${raw.title} Works in Real Workflows`,
    whyItMattersBody: preset.why,
    useCases: preset.useCases,
    setupHeading: "How to Setup & Use This Pack",
    setupIntro: `After unlocking ${raw.title} in your Library, follow these quick steps to put it live:`,
    setupSteps: [
      {
        stepNumber: "01",
        title: "Download & Inspect the Organized Folder",
        description: `Grab the encrypted zip from My Library, extract it, and open ${primaryFolder} to locate the main deliverable.`,
        snippetOrFile: `${primaryFolder}${primaryFile}`,
        proTip: preset.tip,
      },
      {
        stepNumber: "02",
        title: `Open in ${raw.specs.compatibility}`,
        description: `Import or duplicate the ${primaryFormat} file directly into your preferred workspace. All layers, tokens, and presets are clearly labeled.`,
        snippetOrFile: `Compatible: ${raw.specs.compatibility}`,
      },
      {
        stepNumber: "03",
        title: "Customize & Ship Your Project",
        description:
          "Swap in your brand colors, text, or camera presets, then export for web, social, or commercial client delivery.",
        snippetOrFile: `Formats: ${raw.specs.fileFormats.join(" · ")}`,
      },
    ],
  };
}

// [CONFIG]: Default category-based editorial guide generator used when a product omits `editorialGuide`
export const MOCK_PRODUCTS: Product[] = RAW_PRODUCTS.map((raw) => ({
  ...raw,
  editorialGuide: buildEditorialGuide(raw),
}));

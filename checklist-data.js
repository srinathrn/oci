/* =========================================================================
 * Sahi OCI — checklist-data.js
 * -------------------------------------------------------------------------
 * The execution-ordered OCI checklist.
 *
 * Organizing principle: items are grouped by WHEN and HOW the user physically
 * executes them, not by topic. The goal is to never make someone take a
 * second trip for the same type of task and never discover a new form
 * halfway through after everything is already printed.
 *
 * Each item has:
 *   id            — stable identifier, used as the Firestore doc ID
 *   phase         — 0..6
 *   order         — integer, ascending within a phase
 *   title         — short heading
 *   summary       — one-line description
 *   priority      — 'critical' | 'high' | 'medium' | 'low'
 *   dependsOn     — [itemId, ...]. All must be 'done' before this unlocks.
 *                   Lock icon (🔒) and tooltip are shown while any dep is open.
 *   bridges       — [{ fromId, label }, ...]. Visual "✓ <label>" badge shown
 *                   on THIS item when the referenced upstream item is done.
 *                   These are informational only — they do NOT block unlocking.
 *   estimateMins  — rough time cost
 *   needsUpload   — show a Drive upload slot
 *   proTip        — hard-won knowledge
 *   warning       — red callout
 *   steps         — inline sub-steps
 *   links         — [{ label, url }]
 *
 * Phases (execution-ordered):
 *   0 — Digital preparation (at your computer, nothing printed yet)
 *   1 — One print session (print everything at once)
 *   2 — Ink fingerprinting (before notary, because most notaries don't have pads)
 *   3 — Notary appointment (one trip)
 *   4 — Apostille (one trip or mail-in)
 *   5 — Final assembly + BLS/VFS appointment
 *   6 — After submission (track, verify card)
 * ========================================================================= */

export const PHASES = [
  {
    id: 0,
    title: "Digital preparation",
    subtitle: "At your computer. Nothing printed yet.",
    icon: "monitor",
    blurb:
      "Create the online application, draft every form, and collect digital scans. Twenty minutes here saves a reprint later."
  },
  {
    id: 1,
    title: "One print session",
    subtitle: "Print everything at once.",
    icon: "printer",
    blurb:
      "Every piece of paper you'll need goes through the printer in one sitting. No running back to print forgotten forms on the way to the notary."
  },
  {
    id: 2,
    title: "Ink fingerprinting",
    subtitle: "Before the notary appointment.",
    icon: "fingerprint",
    blurb:
      "Most notaries don't have ink pads. Do fingerprints at home on the already-printed forms so you walk into the notary ready to sign."
  },
  {
    id: 3,
    title: "Notary appointment",
    subtitle: "One trip.",
    icon: "pen-tool",
    blurb:
      "Short visit, high stakes. Everything unsigned in your folder, IDs ready, child in tow."
  },
  {
    id: 4,
    title: "Apostille",
    subtitle: "One trip or mail-in — check your state.",
    icon: "stamp",
    blurb:
      "The most state-dependent step. Know your state's walk-in vs. mail rules before you block off a day."
  },
  {
    id: 5,
    title: "Assemble & submit at BLS",
    subtitle: "Final assembly, then one trip to BLS/VFS.",
    icon: "send",
    blurb:
      "Stack the packet in the order the consulate specifies, then drop it at BLS. Receipt in hand = application filed."
  },
  {
    id: 6,
    title: "After submission",
    subtitle: "Track, wait, and verify the card.",
    icon: "inbox",
    blurb:
      "Six to ten weeks of waiting, then a final check when the card arrives. Set reminders for future milestones."
  }
];

export const CHECKLIST = [

  /* =======================================================================
   * PHASE 0 — Digital preparation
   * ======================================================================= */

  {
    id: "p0-create-application",
    phase: 0, order: 10,
    title: "Create the OCI online application",
    summary: "Register on ociservices.gov.in and save the application ID.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 20,
    needsUpload: false,
    proTip:
      "Write your application ID in three places: your notes here, a note on your phone, and a sticky on your printer. You will look for it a dozen times.",
    warning:
      "Use Chrome or Edge. Safari and Firefox have known issues on the OCI portal. Disable VPNs — many ranges are blocked without a clear error message.",
    steps: [
      "Open the OCI portal and choose 'Apply Online for OCI'.",
      "Pick your consulate jurisdiction.",
      "Enter child's personal details exactly as on the birth certificate.",
      "Save the temporary application ID — you'll need it to resume if the session drops."
    ],
    links: [
      { label: "OCI services portal", url: "https://ociservices.gov.in/" }
    ]
  },
  {
    id: "p0-upload-photo",
    phase: 0, order: 20,
    title: "Upload a compliant photo to the online form",
    summary: "2×2 inch, white background, face ~70% of frame, under 1MB, JPEG.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 30,
    needsUpload: true,
    proTip:
      "For babies, lay them on a plain white sheet, shoot from directly above in bright natural light. Eyes open, mouth closed, no pacifier. You'll reshoot several times. That's normal.",
    warning:
      "Background must be PURE white. Off-white, cream, or pale blue will be rejected. JPEG file must be under 1MB or the form won't accept it.",
    steps: [
      "Take or obtain a photo matching MEA specifications.",
      "Resize to 2×2 inches (200×200 px at 100 DPI works for the upload).",
      "Save as JPEG below 1MB.",
      "Upload to the form; also save a copy on your computer for printing later."
    ],
    links: [
      { label: "MEA photo specifications", url: "https://ociservices.gov.in/welcome" }
    ]
  },
  {
    id: "p0-complete-form",
    phase: 0, order: 30,
    title: "Complete and save the online form — do NOT submit yet",
    summary: "Fill every field and save. Final submission happens later.",
    priority: "critical",
    dependsOn: ["p0-create-application"],
    estimateMins: 45,
    needsUpload: false,
    proTip:
      "Write every answer in a plain text file first. When you're confident it's correct, paste it all in one sitting. The portal logs you out after ~20 minutes of inactivity.",
    warning:
      "The portal sometimes drops answers silently when you navigate between pages. After each section, click 'Save' and verify the next page reflects your entries before moving on.",
    steps: [
      "Enter child's personal details (spellings MUST match the birth certificate exactly).",
      "Enter both parents' details — select 'Former Indian Citizen' for any parent who naturalized.",
      "Enter address, travel history, and remaining biographical fields.",
      "Save as 'incomplete' or 'draft' — do not hit final submit yet."
    ],
    links: []
  },
  {
    id: "p0-download-forms",
    phase: 0, order: 40,
    title: "Download ALL required forms in one sitting",
    summary: "Part A PDF, Part B, Parental Affidavit, Consent, BLS cover sheet.",
    priority: "critical",
    dependsOn: ["p0-complete-form"],
    estimateMins: 20,
    needsUpload: false,
    proTip:
      "Save all five PDFs into a single folder called 'OCI to print'. Then Phase 1 is literally one print dialog.",
    warning:
      "Each consulate has its OWN version of Part B. Download Part B from your specific consulate's website, not a random one.",
    steps: [
      "Download Part A PDF from the OCI portal (use your application ID).",
      "Download Part B from your consulate's website.",
      "Download the Parental Affidavit template from your consulate's website.",
      "Download the Consent form (only if one parent won't be at the notary).",
      "Download any BLS/VFS cover sheet required for your jurisdiction."
    ],
    links: [
      { label: "OCI portal (for Part A)", url: "https://ociservices.gov.in/" },
      { label: "Indian embassies & consulates in US", url: "https://www.indianembassyusa.gov.in/" },
      { label: "BLS International USA", url: "https://blsindia-usa.com/" }
    ]
  },
  {
    id: "p0-gather-docs",
    phase: 0, order: 50,
    title: "Gather digital copies of every supporting document",
    summary: "Birth cert, parents' US + Indian passports, OCI cards, renunciation certs.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 25,
    needsUpload: true,
    proTip:
      "Scan or phone-photograph each document and drop them into a single 'OCI scans' folder. You'll want these accessible during the BLS appointment in case something needs re-showing.",
    warning:
      "Hospital-issued baby certificates are NOT acceptable. Use only the state-issued long-form birth certificate with raised or printed state seal.",
    steps: [
      "Scan the child's state-issued birth certificate (both sides).",
      "Scan both parents' current US passport bio pages.",
      "Scan any Indian passport either parent held (expired is fine).",
      "Scan each parent's Surrender/Renunciation Certificate (if naturalized).",
      "Scan both parents' OCI cards if applicable.",
      "Scan one address proof (utility bill / lease / driver's license)."
    ],
    links: [
      { label: "CDC vital records directory", url: "https://www.cdc.gov/nchs/w2w/index.htm" }
    ]
  },

  /* =======================================================================
   * PHASE 1 — One print session
   * ======================================================================= */

  {
    id: "p1-print-session-note",
    phase: 1, order: 5,
    title: "Print everything in one session",
    summary: "Tip: use a laser printer on plain white 8.5×11 paper. Do not staple anything.",
    priority: "medium",
    dependsOn: ["p0-download-forms"],
    estimateMins: 15,
    needsUpload: false,
    proTip:
      "Lay out the 'OCI to print' folder, print one at a time, and label the top of each form with a pencil initial so you can pick up the right stack later. If you don't own a laser printer, FedEx/Office Depot is reliable — avoid the library.",
    warning: null,
    steps: [
      "Use a laser printer if available (inkjet is OK but can smear if humid).",
      "Plain white 20lb paper only. Do not use photo paper for forms.",
      "Do not staple or paperclip anything yet."
    ],
    links: []
  },
  {
    id: "p1-print-part-a",
    phase: 1, order: 10,
    title: "Print OCI Part A — 2 copies",
    summary: "The application PDF you saved from ociservices.gov.in.",
    priority: "critical",
    dependsOn: ["p0-download-forms"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Print single-sided. Double-sided confuses BLS intake staff and has caused returns.",
    warning: null,
    steps: [
      "Open the Part A PDF.",
      "Print two copies, single-sided, black & white is fine."
    ],
    links: []
  },
  {
    id: "p1-print-part-b",
    phase: 1, order: 20,
    title: "Print OCI Part B — 2 copies",
    summary: "The locality/declaration form from your consulate's website.",
    priority: "critical",
    dependsOn: ["p0-download-forms"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Part B has the fingerprint box. You'll ink it in Phase 2, so keep one copy clean as a backup.",
    warning: null,
    steps: [
      "Open your consulate's Part B PDF.",
      "Print two copies, single-sided."
    ],
    links: []
  },
  {
    id: "p1-print-affidavit",
    phase: 1, order: 30,
    title: "Print the Parental Affidavit",
    summary: "The consent template from your consulate's website — do not improvise wording.",
    priority: "critical",
    dependsOn: ["p0-download-forms"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Print one copy. You'll notarize this original; there's no need for duplicates.",
    warning:
      "Custom-worded affidavits are rejected. Use your consulate's exact template verbatim.",
    steps: [
      "Open the Parental Affidavit PDF from your consulate.",
      "Fill it (names, addresses, child's details) in ballpoint black ink — but do NOT sign yet.",
      "Print."
    ],
    links: []
  },
  {
    id: "p1-print-consent",
    phase: 1, order: 40,
    title: "Print the Consent Form (if one parent is unavailable)",
    summary: "Skip if both parents will be at the notary appointment.",
    priority: "medium",
    dependsOn: ["p0-download-forms"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Only needed if one parent can't be physically present at the notary. If both parents will attend, check this item as 'Done' without printing.",
    warning:
      "If the absent parent is abroad, they can notarize at the nearest Indian consulate or US embassy and mail the form to you.",
    steps: [
      "Determine whether one parent will be absent.",
      "If yes: fill and print the consent form (don't sign yet).",
      "If no: mark this item Done — no action needed."
    ],
    links: []
  },
  {
    id: "p1-print-bls-sheet",
    phase: 1, order: 50,
    title: "Print the BLS/VFS cover sheet",
    summary: "Required by some jurisdictions as the top page of the packet.",
    priority: "high",
    dependsOn: ["p0-download-forms"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Check your BLS center's latest checklist before printing — some centers changed to an e-checklist in 2024.",
    warning: null,
    steps: [
      "Download from your BLS center's page.",
      "Print, sign where indicated."
    ],
    links: [
      { label: "BLS International USA", url: "https://blsindia-usa.com/" }
    ]
  },
  {
    id: "p1-print-photos",
    phase: 1, order: 60,
    title: "Print child's passport photos — 4 copies",
    summary: "2×2 inch, matte finish, white background, face ~70% of frame.",
    priority: "critical",
    dependsOn: ["p0-upload-photo"],
    estimateMins: 20,
    needsUpload: false,
    proTip:
      "Costco, Walgreens, and CVS all do these for under $15. Ask specifically for 'India OCI 2x2 matte.' Bring the digital file on a USB stick or upload via their site.",
    warning:
      "Do NOT print these on your home printer on photo paper — they will be rejected. Use a commercial print service.",
    steps: [
      "Send or bring the digital photo file to a photo printing service.",
      "Print 4 copies at 2×2 inch, matte finish.",
      "Inspect: white background, no shadows, face ~70% of frame."
    ],
    links: []
  },
  {
    id: "p1-print-supporting",
    phase: 1, order: 70,
    title: "Print photocopies of supporting documents",
    summary: "Birth cert, parents' passports bio pages, OCI cards, address proof.",
    priority: "critical",
    dependsOn: ["p0-gather-docs"],
    estimateMins: 10,
    needsUpload: false,
    proTip:
      "Keep originals untouched — you'll submit the apostilled birth cert original in Phase 5, but ALL other items are photocopies only. Sign each copy in the corner with 'Self-attested' + date for parents' passport + OCI copies.",
    warning: null,
    steps: [
      "Photocopy child's birth certificate (front, and back if anything is printed there).",
      "Photocopy both parents' US passport bio pages.",
      "Photocopy both parents' OCI cards (if any).",
      "Photocopy one address proof.",
      "Self-attest (sign & date) each photocopy of passports and OCI cards."
    ],
    links: []
  },

  /* =======================================================================
   * PHASE 2 — Ink fingerprinting
   * ======================================================================= */

  {
    id: "p2-buy-ink-pad",
    phase: 2, order: 10,
    title: "Buy an archival black ink pad",
    summary: "Pigment-based, acid-free. NOT a regular office stamp pad.",
    priority: "high",
    dependsOn: [],
    estimateMins: 10,
    needsUpload: false,
    proTip:
      "Amazon search for 'archival ink pad black pigment' — about $8. Regular stamp pads use dye-based ink that smears and fades over time and may be rejected.",
    warning: null,
    steps: [
      "Order a pigment-based archival black ink pad.",
      "Also grab: baby wipes (many), paper towels, and a damp rag."
    ],
    links: [
      { label: "Amazon — archival ink pads", url: "https://www.amazon.com/s?k=archival+ink+pad+pigment+black" }
    ]
  },
  {
    id: "p2-practice",
    phase: 2, order: 20,
    title: "Practice a fingerprint on scratch paper",
    summary: "Figure out how much pressure gives a clear print before touching the form.",
    priority: "medium",
    dependsOn: ["p2-buy-ink-pad"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Press firmly but don't roll. Rolling creates a doubled impression. A clean press-and-lift is what you want.",
    warning: null,
    steps: [
      "Ink your own thumb on scratch paper.",
      "Do 3–4 test prints to find the right pressure."
    ],
    links: []
  },
  {
    id: "p2-fingerprint",
    phase: 2, order: 30,
    title: "Ink child's fingers onto Part B fingerprint boxes",
    summary: "Right thumb, then left thumb into the designated boxes.",
    priority: "critical",
    dependsOn: ["p2-practice", "p1-print-part-b"],
    estimateMins: 20,
    needsUpload: false,
    proTip:
      "Do this when the child is calm or sleepy — fed, clean diaper, near a nap. A fussy baby smears. Keep baby wipes within arm's reach.",
    warning:
      "Do this BEFORE the notary appointment. Many notaries do not have ink pads. The fingerprints must be on the physical paper you bring.",
    steps: [
      "Ink the right thumb lightly on the pad.",
      "Press (don't roll) onto the right-thumb box on Part B.",
      "Wipe the thumb immediately with a baby wipe.",
      "Repeat for the left thumb.",
      "If smudged: use your backup printed Part B copy."
    ],
    links: []
  },
  {
    id: "p2-dry",
    phase: 2, order: 40,
    title: "Let the fingerprints dry completely (15 min)",
    summary: "Do not handle the form until the ink is fully dry.",
    priority: "medium",
    dependsOn: ["p2-fingerprint"],
    estimateMins: 15,
    needsUpload: false,
    proTip:
      "Lay the form flat on a clean surface. Don't stack anything on it. Archival ink dries in 10–15 minutes.",
    warning: null,
    steps: [
      "Set a 15-minute timer.",
      "Do not stack, fold, or move the form until the timer goes off."
    ],
    links: []
  },
  {
    id: "p2-verify",
    phase: 2, order: 50,
    title: "Verify all fingerprint boxes are filled and clear",
    summary: "Check each box against the form's instructions.",
    priority: "high",
    dependsOn: ["p2-dry"],
    estimateMins: 5,
    needsUpload: true,
    proTip:
      "Photograph the fingerprinted page at high resolution. If BLS claims it's unclear later, you have evidence of what you submitted.",
    warning: null,
    steps: [
      "Inspect each fingerprint — it should be a clean, full impression.",
      "If any are incomplete: use the backup Part B copy and redo.",
      "Photograph the page for your records."
    ],
    links: []
  },

  /* =======================================================================
   * PHASE 3 — Notary appointment
   * ======================================================================= */

  {
    id: "p3-call-ahead",
    phase: 3, order: 10,
    title: "Call ahead — confirm the notary will handle this",
    summary: "Ask specifically about consulate affidavits. Not every notary will.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 10,
    needsUpload: false,
    proTip:
      "UPS Store notaries are reliable. AAA offices (free for members) see lots of international paperwork. Banks are hit-or-miss. Call two or three and compare.",
    warning:
      "Ask this exact question: 'Can you notarize a parental consent affidavit for submission to the Indian consulate? Both parents will sign, and the child will be present. What's the fee per signature?' If they hesitate, call the next one.",
    steps: [
      "Find 2–3 notaries within a 15-minute drive.",
      "Call each and ask the question above.",
      "Pick the one that confirms and has the earliest availability."
    ],
    links: []
  },
  {
    id: "p3-book",
    phase: 3, order: 20,
    title: "Book the appointment or confirm walk-in hours",
    summary: "Add to calendar with a 30-minute buffer for parking.",
    priority: "high",
    dependsOn: ["p3-call-ahead"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Book for mid-morning — notaries are freshest, and you're not rushing a child who's already had a full day.",
    warning: null,
    steps: [
      "Book the slot.",
      "Add to calendar with a parking buffer."
    ],
    links: []
  },
  {
    id: "p3-bring-part-a",
    phase: 3, order: 30,
    title: "Bring printed Part A (unsigned)",
    summary: "From Phase 1. Do NOT sign before arriving.",
    priority: "critical",
    dependsOn: ["p1-print-part-a"],
    bridges: [{ fromId: "p1-print-part-a", label: "printed" }],
    estimateMins: 1,
    needsUpload: false,
    proTip:
      "Keep it flat in a clean manila folder — no wrinkles, no coffee stains.",
    warning: null,
    steps: ["Pack Part A in your notary folder."],
    links: []
  },
  {
    id: "p3-bring-affidavit",
    phase: 3, order: 40,
    title: "Bring printed Parental Affidavit (unsigned)",
    summary: "From Phase 1. Do NOT sign before arriving.",
    priority: "critical",
    dependsOn: ["p1-print-affidavit"],
    bridges: [{ fromId: "p1-print-affidavit", label: "printed" }],
    estimateMins: 1,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Pack the affidavit."],
    links: []
  },
  {
    id: "p3-bring-consent",
    phase: 3, order: 50,
    title: "Bring Consent Form (if printed)",
    summary: "Only if one parent is absent — otherwise skip.",
    priority: "medium",
    dependsOn: [],
    bridges: [{ fromId: "p1-print-consent", label: "printed" }],
    estimateMins: 1,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["If you printed a consent form, pack it unsigned."],
    links: []
  },
  {
    id: "p3-bring-id",
    phase: 3, order: 60,
    title: "Bring both parents' photo ID",
    summary: "Current US passports or driver's licenses.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 2,
    needsUpload: false,
    proTip:
      "Passports are safer than driver's licenses — no notary has ever objected to a passport, but some question expired-soon DLs.",
    warning: null,
    steps: [
      "Gather both parents' photo IDs.",
      "Check they're not expired."
    ],
    links: []
  },
  {
    id: "p3-bring-child",
    phase: 3, order: 70,
    title: "Bring the child (physically present)",
    summary: "Most notaries require the minor to be present when a parental affidavit is signed.",
    priority: "high",
    dependsOn: [],
    estimateMins: 2,
    needsUpload: false,
    proTip:
      "Snacks, toys, a pacifier, a change of diaper — the whole bag. Twenty minutes at a notary is longer than it sounds.",
    warning: null,
    steps: ["Bring the child and their usual kit."],
    links: []
  },
  {
    id: "p3-bring-cash",
    phase: 3, order: 80,
    title: "Bring $40 in cash as a buffer",
    summary: "Notaries charge per signature, not per document. Two parents = 2× fees per form.",
    priority: "medium",
    dependsOn: [],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Hit the ATM on the way."],
    links: []
  },
  {
    id: "p3-sign-part-a",
    phase: 3, order: 90,
    title: "Sign Part A in front of the notary",
    summary: "Do NOT sign until the notary is watching.",
    priority: "critical",
    dependsOn: ["p3-book", "p3-bring-part-a"],
    estimateMins: 5,
    needsUpload: false,
    proTip: null,
    warning:
      "Notarization requires witnessing your signature live. Any document you sign at home is invalid for this purpose.",
    steps: [
      "Wait for the notary to signal.",
      "Sign legibly — match your ID's signature.",
      "Watch the notary apply seal + signature."
    ],
    links: []
  },
  {
    id: "p3-sign-affidavit",
    phase: 3, order: 100,
    title: "Sign the Parental Affidavit in front of the notary",
    summary: "Both parents sign, one at a time, with the notary watching each.",
    priority: "critical",
    dependsOn: ["p3-book", "p3-bring-affidavit"],
    estimateMins: 10,
    needsUpload: true,
    proTip:
      "Photograph each notarized page the moment you receive it. Backup if BLS loses anything.",
    warning: null,
    steps: [
      "Parent 1 signs.",
      "Parent 2 signs.",
      "Notary seals, signs, and adds commission number."
    ],
    links: []
  },
  {
    id: "p3-sign-consent",
    phase: 3, order: 110,
    title: "Sign Consent Form (if applicable)",
    summary: "If one parent is absent, the present parent signs the consent form here.",
    priority: "medium",
    dependsOn: [],
    estimateMins: 5,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Sign (if printed), watch notary seal."],
    links: []
  },
  {
    id: "p3-verify-seals",
    phase: 3, order: 120,
    title: "Verify every notarized page has the full seal",
    summary: "Stamp + signature + commission number + expiration date.",
    priority: "critical",
    dependsOn: ["p3-sign-part-a", "p3-sign-affidavit"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Some states require an EMBOSSED seal for apostille. If only a rubber stamp is applied and your state requires embossing, ask for embossing now — otherwise the apostille office will reject it.",
    warning: null,
    steps: [
      "Flip through every notarized page.",
      "Confirm each has: stamp, signature, commission number, expiration date.",
      "Photograph each page before leaving."
    ],
    links: []
  },

  /* =======================================================================
   * PHASE 4 — Apostille
   * ======================================================================= */

  {
    id: "p4-find-office",
    phase: 4, order: 10,
    title: "Find your state's apostille office",
    summary: "Birth cert apostille goes to the STATE OF ISSUE, not where you now live.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 15,
    needsUpload: false,
    proTip:
      "Our Resources page has a per-state directory with fees, hours, and walk-in vs. mail-in rules.",
    warning:
      "Birth certificate apostille comes from the state where the birth was registered. If your child was born in CA and you now live in TX, you need California's apostille office.",
    steps: [
      "Confirm which state issued the birth certificate.",
      "Open that state's Secretary of State → Apostille page.",
      "Note address, hours, fees, and payment method."
    ],
    links: [
      { label: "Sahi OCI Resources — apostille directory", url: "resources.html#apostille" },
      { label: "NASS state apostille contacts", url: "https://www.nass.org/can-I/apostille-authentication-certificate" }
    ]
  },
  {
    id: "p4-walkin-or-mail",
    phase: 4, order: 20,
    title: "Decide: walk-in or mail-in",
    summary: "Some states are mail-only. Some require appointments. Check before you plan.",
    priority: "critical",
    dependsOn: ["p4-find-office"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Walk-in = same day, requires a trip. Mail-in = 1–4 weeks, zero travel. If the office is within a 90-minute drive and walk-in is available, take the trip.",
    warning: null,
    steps: [
      "Read your state's current rules.",
      "Pick your path and block time on the calendar."
    ],
    links: []
  },
  {
    id: "p4-check-hours",
    phase: 4, order: 30,
    title: "Confirm current office hours and processing times",
    summary: "Walk-in cutoffs are often 2–3 hours before the office officially closes.",
    priority: "high",
    dependsOn: ["p4-walkin-or-mail"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "LA's walk-in has a 2-hour Monday wait — go Tuesday morning. NY is mail-only in most cases. Always verify on the state SoS site.",
    warning: null,
    steps: [
      "Note the walk-in cutoff time (often 3pm for a '5pm close').",
      "Note current mail-in processing time."
    ],
    links: []
  },
  {
    id: "p4-prepare-payment",
    phase: 4, order: 40,
    title: "Prepare payment in the accepted form",
    summary: "Most apostille offices accept ONLY money orders or certified checks.",
    priority: "critical",
    dependsOn: ["p4-find-office"],
    estimateMins: 15,
    needsUpload: false,
    proTip:
      "USPS sells money orders for $2. Most banks do them free for account holders. Personal checks and cash are usually rejected.",
    warning: null,
    steps: [
      "Confirm the current fee (it's per document).",
      "Get a money order or certified check for the exact amount."
    ],
    links: []
  },
  {
    id: "p4-apostille-birth",
    phase: 4, order: 50,
    title: "Apostille the child's birth certificate (ORIGINAL)",
    summary: "Submit the original, not a copy.",
    priority: "critical",
    dependsOn: ["p4-prepare-payment", "p0-gather-docs"],
    estimateMins: 60,
    needsUpload: true,
    proTip:
      "Photograph the original birth certificate (both sides, high-res) before you submit. If it gets lost in the mail, the image is what you'll use to request a replacement from vital records.",
    warning:
      "You are sending the ORIGINAL document. It comes back with an apostille page stapled on — do not remove that staple.",
    steps: [
      "Photograph the original.",
      "Attach a state cover letter with contact info and a self-addressed return envelope.",
      "Submit in person OR send via USPS Priority with tracking + prepaid USPS Priority return envelope.",
      "Do NOT use UPS/FedEx — some states reject couriered packages."
    ],
    links: []
  },
  {
    id: "p4-apostille-affidavit",
    phase: 4, order: 60,
    title: "Apostille the notarized Parental Affidavit",
    summary: "Some consulates require this. Check your jurisdiction.",
    priority: "high",
    dependsOn: ["p3-sign-affidavit", "p4-prepare-payment"],
    bridges: [{ fromId: "p3-sign-affidavit", label: "notarized" }],
    estimateMins: 30,
    needsUpload: true,
    proTip:
      "A few consulates (NY, SF) don't require affidavit apostille. Check before paying for it — it's usually $10–25 per document.",
    warning:
      "Apostille MUST come AFTER notarization. The apostille certifies the notary's signature; there's nothing to certify if notarization hasn't happened yet.",
    steps: [
      "Confirm your consulate requires this.",
      "Submit the notarized affidavit with the same payment + envelope process as the birth cert."
    ],
    links: []
  },
  {
    id: "p4-apostille-consent",
    phase: 4, order: 70,
    title: "Apostille the Consent Form (if applicable)",
    summary: "Only if you had to file a single-parent consent in Phase 3.",
    priority: "medium",
    dependsOn: [],
    bridges: [{ fromId: "p3-sign-consent", label: "notarized" }],
    estimateMins: 30,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["If applicable, apostille alongside the affidavit."],
    links: []
  },
  {
    id: "p4-copies-before-mail",
    phase: 4, order: 80,
    title: "Make photocopies before mailing anything",
    summary: "Scan or copy every page of every document going in the envelope.",
    priority: "high",
    dependsOn: [],
    estimateMins: 10,
    needsUpload: false,
    proTip:
      "If anything gets lost, you'll be shocked how useful the copies are when calling the state office.",
    warning: null,
    steps: [
      "Photocopy (or scan) everything going into the mail.",
      "Keep copies in a labeled envelope at home."
    ],
    links: []
  },
  {
    id: "p4-track-return",
    phase: 4, order: 90,
    title: "Track the return package & inspect on arrival",
    summary: "Apostille page + original arrives stapled.",
    priority: "high",
    dependsOn: ["p4-apostille-birth"],
    estimateMins: 10,
    needsUpload: true,
    proTip:
      "When it arrives, check: (1) original is attached intact, (2) apostille page has state seal + serial number, (3) apostille number is legible. Photograph both before submitting to BLS.",
    warning: null,
    steps: [
      "Check tracking daily after day 7.",
      "Inspect contents immediately upon arrival.",
      "Upload a scan to your Drive for your records."
    ],
    links: []
  },

  /* =======================================================================
   * PHASE 5 — Assemble & submit at BLS
   * ======================================================================= */

  {
    id: "p5-book-bls",
    phase: 5, order: 10,
    title: "Book BLS appointment",
    summary: "Morning slots are safer — afternoon queues balloon.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 15,
    needsUpload: false,
    proTip:
      "Most BLS centers accept walk-ins, but booking guarantees a slot. For minors, at least one parent must be physically present — many centers actually require both. Confirm when booking.",
    warning: null,
    steps: [
      "Log in to blsindia-usa.com with your OCI application ID.",
      "Pick the earliest available morning slot.",
      "Add to calendar with travel + parking buffer."
    ],
    links: [
      { label: "BLS International USA", url: "https://blsindia-usa.com/" }
    ]
  },
  {
    id: "p5-packet-01-cover",
    phase: 5, order: 20,
    title: "Packet page 1: BLS/VFS cover sheet (on top)",
    summary: "Required by most jurisdictions — signed.",
    priority: "critical",
    dependsOn: ["p1-print-bls-sheet"],
    bridges: [{ fromId: "p1-print-bls-sheet", label: "printed" }],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Place the BLS cover sheet on top of the packet."],
    links: []
  },
  {
    id: "p5-packet-02-part-a",
    phase: 5, order: 30,
    title: "Packet page 2: OCI Part A (notarized)",
    summary: "With photo glued in the designated box.",
    priority: "critical",
    dependsOn: ["p3-sign-part-a", "p1-print-photos"],
    bridges: [
      { fromId: "p3-sign-part-a", label: "notarized" },
      { fromId: "p1-print-photos", label: "photos ready" }
    ],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Use a glue stick on the photo — not tape, not staples. A small dab in each corner is enough.",
    warning: null,
    steps: [
      "Glue one photo into the photo box on Part A.",
      "Place Part A below the cover sheet."
    ],
    links: []
  },
  {
    id: "p5-packet-03-part-b",
    phase: 5, order: 40,
    title: "Packet page 3: OCI Part B (with fingerprints)",
    summary: "From Phase 2.",
    priority: "critical",
    dependsOn: ["p2-verify"],
    bridges: [{ fromId: "p2-verify", label: "fingerprinted" }],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Place Part B below Part A."],
    links: []
  },
  {
    id: "p5-packet-04-birth",
    phase: 5, order: 50,
    title: "Packet page 4: Birth certificate (apostilled original)",
    summary: "The apostille page stapled to the original.",
    priority: "critical",
    dependsOn: ["p4-track-return"],
    bridges: [{ fromId: "p4-apostille-birth", label: "apostilled" }],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Place apostilled birth certificate in the packet."],
    links: []
  },
  {
    id: "p5-packet-05-copy",
    phase: 5, order: 60,
    title: "Packet page 5: Photocopy of birth certificate",
    summary: "Unsigned photocopy.",
    priority: "high",
    dependsOn: ["p1-print-supporting"],
    bridges: [{ fromId: "p1-print-supporting", label: "copies printed" }],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Add the birth cert photocopy."],
    links: []
  },
  {
    id: "p5-packet-06-passports",
    phase: 5, order: 70,
    title: "Packet page 6: Parents' passport copies (self-attested)",
    summary: "Both parents, current US passports.",
    priority: "critical",
    dependsOn: ["p1-print-supporting"],
    bridges: [{ fromId: "p1-print-supporting", label: "copies printed" }],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Add both self-attested passport copies."],
    links: []
  },
  {
    id: "p5-packet-07-oci",
    phase: 5, order: 80,
    title: "Packet page 7: Parents' OCI copies (if applicable)",
    summary: "Both parents, if either holds an OCI card.",
    priority: "high",
    dependsOn: [],
    bridges: [{ fromId: "p1-print-supporting", label: "copies printed" }],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["If applicable, add self-attested OCI copies."],
    links: []
  },
  {
    id: "p5-packet-08-affidavit",
    phase: 5, order: 90,
    title: "Packet page 8: Parental Affidavit (notarized + apostilled if required)",
    summary: "From Phase 3 + Phase 4.",
    priority: "critical",
    dependsOn: ["p3-sign-affidavit"],
    bridges: [
      { fromId: "p3-sign-affidavit", label: "notarized" },
      { fromId: "p4-apostille-affidavit", label: "apostilled" }
    ],
    estimateMins: 2,
    needsUpload: false,
    proTip: null,
    warning: null,
    steps: ["Add the affidavit."],
    links: []
  },
  {
    id: "p5-packet-09-photos",
    phase: 5, order: 100,
    title: "Packet page 9: Extra passport photos (loose)",
    summary: "Two spares in a small clear sleeve.",
    priority: "high",
    dependsOn: ["p1-print-photos"],
    bridges: [{ fromId: "p1-print-photos", label: "photos ready" }],
    estimateMins: 2,
    needsUpload: false,
    proTip:
      "Use a cheap plastic photo sleeve, NOT a staple or paperclip. Clips damage photos; BLS has rejected packets over a bent photo.",
    warning: null,
    steps: ["Place 2 extra photos in a small sleeve."],
    links: []
  },
  {
    id: "p5-packet-10-payment",
    phase: 5, order: 110,
    title: "Packet page 10: Payment (money order or card)",
    summary: "OCI minor fee + BLS service fee + optional courier return.",
    priority: "critical",
    dependsOn: [],
    estimateMins: 20,
    needsUpload: false,
    proTip:
      "As of 2025: ~$275 (OCI minor) + ~$18 (BLS service) + ~$20 (courier) = about $313. Check current amount on BLS site the morning of.",
    warning:
      "BLS does NOT accept personal checks or cash. Bring a money order for the exact amount, or be ready to pay by card if the center allows it.",
    steps: [
      "Confirm fee total on the BLS website.",
      "Get money orders for the total amount.",
      "Bring a backup card just in case."
    ],
    links: []
  },
  {
    id: "p5-attend",
    phase: 5, order: 120,
    title: "Attend the BLS appointment",
    summary: "Arrive 20 minutes early. Bring the child if required.",
    priority: "critical",
    dependsOn: ["p5-book-bls", "p5-packet-10-payment"],
    estimateMins: 90,
    needsUpload: true,
    proTip:
      "GUARD THE RECEIPT. It has your BLS reference number — the only way to check status later. Photograph it the moment you get it.",
    warning: null,
    steps: [
      "Arrive 20 minutes early.",
      "Check in at reception, show IDs.",
      "Hand over the packet.",
      "Pay the fee, collect the receipt, and photograph it before leaving the building."
    ],
    links: []
  },

  /* =======================================================================
   * PHASE 6 — After submission
   * ======================================================================= */

  {
    id: "p6-save-tracking",
    phase: 6, order: 10,
    title: "Save your BLS tracking number in your notes",
    summary: "Keep it alongside your OCI application ID.",
    priority: "high",
    dependsOn: ["p5-attend"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "Paste both numbers into the Notes field on this item so they're always at hand.",
    warning: null,
    steps: [
      "Copy BLS reference number + OCI application ID.",
      "Paste into the Notes field here."
    ],
    links: []
  },
  {
    id: "p6-check-status",
    phase: 6, order: 20,
    title: "Check application status weekly",
    summary: "Every Monday morning on ociservices.gov.in.",
    priority: "medium",
    dependsOn: ["p6-save-tracking"],
    estimateMins: 3,
    needsUpload: false,
    proTip:
      "Save a screenshot each week as a paper trail.",
    warning: null,
    steps: [
      "Open the OCI status tracker.",
      "Enter your application ID + DOB.",
      "Screenshot the page each week."
    ],
    links: [
      { label: "OCI services portal (status)", url: "https://ociservices.gov.in/" }
    ]
  },
  {
    id: "p6-timeline",
    phase: 6, order: 30,
    title: "Expect 8–12 weeks typical processing",
    summary: "Most applications sit at 'Under Process' for most of the wait.",
    priority: "low",
    dependsOn: [],
    estimateMins: 1,
    needsUpload: false,
    proTip:
      "Don't panic before week 10. If status hasn't moved by week 12, email the consulate (not BLS) with your application ID and BLS receipt number. Keep it under 150 words.",
    warning: null,
    steps: [
      "Mark calendar for week 12 check-in.",
      "Draft a polite follow-up email template in advance."
    ],
    links: []
  },
  {
    id: "p6-verify-card",
    phase: 6, order: 40,
    title: "Verify every printed field when the OCI card arrives",
    summary: "Name, DOB, place of birth, parents' names, file number.",
    priority: "critical",
    dependsOn: ["p6-check-status"],
    estimateMins: 15,
    needsUpload: true,
    proTip:
      "Typos happen. Fixing them within 30 days of issue is free. After 30 days, you pay again. Compare against the passport letter by letter.",
    warning: null,
    steps: [
      "Inspect every field.",
      "Compare against the child's passport.",
      "Photograph both sides for your records.",
      "If any field is wrong, email the consulate within 30 days with photos."
    ],
    links: []
  },
  {
    id: "p6-future-reminder",
    phase: 6, order: 50,
    title: "Set future reminders (age 20 re-issuance + passport renewals)",
    summary: "OCI must be re-issued at age 20 and the portal updated on each new passport.",
    priority: "low",
    dependsOn: ["p6-verify-card"],
    estimateMins: 5,
    needsUpload: false,
    proTip:
      "US kids renew passports at 5, 16, and then every 10 years. Each renewal = 10-minute online OCI update (free). Set recurring calendar reminders now so future-you remembers.",
    warning: null,
    steps: [
      "Calendar event: 'OCI re-issuance, child's age 19.5'.",
      "Recurring reminder: 'Update OCI portal after each US passport renewal'."
    ],
    links: []
  }
];

/* -------------------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------------------- */

export function itemsByPhase(phaseId) {
  return CHECKLIST
    .filter(item => item.phase === phaseId)
    .sort((a, b) => a.order - b.order);
}

export function itemById(id) {
  return CHECKLIST.find(i => i.id === id) || null;
}

/**
 * True if every item in `dependsOn` is 'done' in the provided progress map.
 */
export function isItemUnlocked(item, progressMap) {
  if (!item.dependsOn || item.dependsOn.length === 0) return true;
  return item.dependsOn.every(depId => (progressMap?.[depId]?.status === 'done'));
}

/**
 * Returns [{ label }] for each bridge on `item` whose upstream item is done.
 * Used to render "✓ printed", "✓ notarized" badges inline.
 */
export function activeBridges(item, progressMap) {
  if (!item.bridges || !item.bridges.length) return [];
  return item.bridges.filter(b => progressMap?.[b.fromId]?.status === 'done');
}

/**
 * Overall + per-phase completion.
 */
export function computeProgress(progressMap) {
  const total = CHECKLIST.length;
  let done = 0;
  const byPhase = {};
  for (const phase of PHASES) byPhase[phase.id] = { total: 0, done: 0 };

  for (const item of CHECKLIST) {
    byPhase[item.phase].total++;
    if (progressMap?.[item.id]?.status === 'done') {
      done++;
      byPhase[item.phase].done++;
    }
  }

  const overall = total === 0 ? 0 : Math.round((done / total) * 100);
  for (const p of Object.keys(byPhase)) {
    const { total: t, done: d } = byPhase[p];
    byPhase[p].pct = t === 0 ? 0 : Math.round((d / t) * 100);
  }
  return { overall, done, total, byPhase };
}

/**
 * Single most important next action — first unlocked, not-done item by phase/order.
 */
export function nextAction(progressMap) {
  const sorted = [...CHECKLIST].sort((a, b) =>
    a.phase - b.phase || a.order - b.order);
  for (const item of sorted) {
    const status = progressMap?.[item.id]?.status;
    if (status === 'done') continue;
    if (isItemUnlocked(item, progressMap)) return item;
  }
  return null;
}

// Expose for non-module contexts.
window.SAHI_CHECKLIST = CHECKLIST;
window.SAHI_PHASES = PHASES;
window.SAHI_checklistHelpers = {
  itemsByPhase, itemById, isItemUnlocked, activeBridges, computeProgress, nextAction
};

# Teacher Portal visual refresh — 2026-11-29

Reference: the nine blue Teacher Portal UI images supplied by the user. This is
a presentation-only update to the existing Angular Teacher Portal, not a new
application or a replacement workflow. No deployment, staging, commit or push.

## Presentation

- Deep navy/cobalt surfaces with cyan highlights, light glass cards, rounded
  controls, shadows and visible keyboard focus.
- Existing sidebar routes receive decorative vector icons, active gradients and
  landscape imagery. Existing scroll behavior is retained.
- Login, registration, OTP and password recovery use a shared split composition
  with teacher imagery. Tablet/mobile layouts stack the image and original form.
- Dashboard uses an illustrated Sri Lankan landscape, revised overview cards and
  responsive action/card grids. Overview cards remain noninteractive.
- Existing class, batch, roster, profile, resource, assignment, notification,
  earnings and other Teacher screens inherit the scoped visual system.
- Decorative learning-book artwork accompanies secondary page titles. Actual
  profile photos continue to use the existing user-selected photo workflow.
- New decorative copy has Tamil/Sinhala translations. Existing translation and
  language-selection logic is unchanged.

All theme selectors target Teacher custom elements/classes. No Student/Admin
feature or shared shell implementation was changed. No reference-image sample
Teacher identity, verification result, counts, chart data, fake student, NIC or
credential was copied into application state.

## Functionality preservation

Services, routes, guards, form event handlers, validation and API boundaries are
unchanged. All existing Angular property/event bindings in the three edited
templates were compared against HEAD after normalizing expression whitespace;
the expressions match. Markup adds decorative wrappers/images and replaces a
decorative dashboard emoji with a landscape image. Existing controls remain.

No dependency changes. The implementation is in `_teacher-premium.scss`, imported
only by the Web stylesheet, plus dashboard presentation CSS and the existing
Teacher authentication/dashboard templates.

## Validation

- `npm run build:web`: PASS after final CSS/assets.
- `npm test`: Web 889/889 PASS; Admin 1/1 PASS. Existing CDK focus warnings in
  Settings/Support fixtures remain non-failing. No tests disabled or changed.
- `npm run check:structure`: PASS.
- `git diff --check`: PASS.
- Native Chrome preview inspected desktop login/dashboard, overview cards,
  student management, tablet dashboard/registration and mobile registration.
- Isolated browser verification subsequently became available. Login,
  registration, six-field OTP and forgot-password layouts were checked at
  1366×900, 768×1024 and 390×844; document scrollWidth equalled clientWidth.
- Dashboard checked at all three viewports in English/Tamil/Sinhala: document
  and main-content horizontal overflow absent; hero image loaded; overview
  interactive-control count remained zero. Header contrast correction verified.
- Students, Resources, Profile, Notifications and Classes checked at desktop and
  mobile widths: no document/main overflow, no broken HTML images, readable
  heading colours. Navigation and password visibility toggle worked.
- Isolated browser error log was empty during the successful final checks.
  Native Chrome initially showed its existing favicon 404/oversized-logo warning.
- Final Windows Chrome-tab cleanup was blocked when Computer Use could not
  verify the browser URL; no further browser input was attempted. Isolated
  browser viewport was reset. Native responsive preview may remain open.

These visual checks do not assert real backend availability or replace the
existing T01–T15 integration requirements.

## Generated assets and exact prompts

Generated with the built-in `image_gen` tool. Originals were retained under
Codex generated images; copies used by the application are:

- `apps/web/public/teacher-premium/teacher-hero.png`
- `apps/web/public/teacher-premium/highlands.png`
- `apps/web/public/teacher-premium/learning-tools.png`

The teacher is a fictional decorative subject, never an account avatar or proof
of verification. Existing UR GURU logo is reused without replacement.

### Teacher hero

> Create a premium photorealistic website hero asset for Sri Lankan A/L teacher platform UR GURU. A friendly professional adult Sri Lankan woman teacher in an elegant royal blue sari with subtle silver border, working at a modern laptop at a tidy desk with books and a small plant, softly blurred modern library background. Three-quarter composition, teacher positioned on the RIGHT half, LEFT half deep midnight navy gradient empty negative space for live HTML heading. Cinematic soft daylight, rich cobalt and cyan rim light, natural realistic skin and hands, refined polished education technology editorial photography, not a cartoon. Wide landscape 3:2. No text, no lettering, no logos, no UI, no watermarks. Subject must be fictional, not a real identifiable teacher.

### Highlands

> Use case: stylized-concept. Asset type: wide decorative landscape background for premium Sri Lankan teacher dashboard. Create a panoramic cinematic digital matte painting, blue hour over Sri Lankan Sigiriya rock fortress with small lush green foothills, distant layered blue mountains and pine-like foreground forest silhouettes at sides, softly glowing sunrise on horizon, deep midnight navy and cobalt palette with vivid azure cyan light flowing ribbon low across bottom right. Refined premium education technology brand mood, tasteful and realistic, peaceful, detailed. Very wide landscape 3:2 image, main landmark on RIGHT third, LEFT half mostly deep navy atmospheric negative space for live HTML greeting. No people, no UI, no charts, no text, no letters, no logos, no watermarks.

### Learning tools

Transparent-background generation requested:

> Create a single premium 3D education illustration asset on a fully transparent background for a blue teacher platform. Compact tasteful arrangement of three cobalt and light-blue hardcover books with a small blue graduation cap, a glossy cyan open book and one minimal translucent glass geometric shape. High-end soft 3D product rendering, rounded polished surfaces, blue cyan violet accents, studio lighting, subtle contact shadows, front three-quarter view. Objects grouped tightly centered, landscape 3:2 composition, generous transparent margin. No letters, text, numbers, logos, UI, badges, symbols suggesting actual verification, people or watermarks. Decorative asset only.

## Follow-up refinements — 29 November 2026

- Separated teacher portrait from the heading and removed its dark overlay so the face stays visible.
- Added distinct registration books, OTP envelope, password recovery laptop and reset shield illustrations. Existing form controls, validation and handlers remain intact; new conditional bindings only choose decorative artwork/copy.
- Moved XACT registration guidance above the grid and added a scoped two-column desktop / one-column mobile layout. Verified desktop tracks approximately 596px / 426px and mobile 340px without horizontal page overflow.
- Styled all eight existing Quick Actions with the reference pastel blue, purple, orange and green tile treatment, preserving their destinations.
- Browser checks: registration and OTP illustrations visible; recovery/reset artwork loaded with no broken images; mobile reset layout checked; teacher portrait has no heading overlap; dashboard retains eight action links. No backend authentication or password mutation was attempted.
- Validation: npm test passed (web and admin), workspace structure passed, git diff --check passed. Production web build rerun after final CSS adjustment.

### Additional generated assets and exact prompts

Assets saved in apps/web/public/teacher-premium/. Generated originals retained in the Codex generated_images directory.

**otp-envelope.png** (transparent background requested):

> A premium 3D decorative illustration of an open glossy blue envelope with a white letter emerging, cyan luminous paper edge, small blue shield with white check shape beside it, elegant floating letter shapes without text, cobalt cyan and violet palette, soft studio lighting, front three-quarter view, fully transparent background, centered compact composition, no text, no numbers, no logos, no UI, no watermark. For an email verification screen, illustration only, not a real status badge.

**recovery-laptop.png** (transparent background requested):

> A premium 3D decorative illustration of a modern open blue laptop with a glossy padlock on its screen and a small circular recovery arrow floating beside the laptop, cobalt azure cyan and violet highlights, softly glowing rim light, studio product rendering, centered compact composition, fully transparent background. No text, no letters, no numbers, no logo, no UI, no watermark. For a teacher forgot-password screen.

**reset-shield.png** (transparent background requested):

> A premium 3D decorative illustration of a luminous blue glass shield holding a glossy closed padlock, small rounded blank password field beneath with abstract circular dots, elegant subtle orbit ring, cobalt cyan violet highlights, soft studio product rendering, centered compact composition on fully transparent background. No text, no letters, no readable passwords, no logo, no UI screen, no watermark. For a teacher reset-password screen.

## Light Tutor authentication follow-up — 30 November 2026

Tutor welcome, sign-in and registration now use a white/light-blue form area with blue tutor artwork, matching the supplied Student layout direction. Student pages/styles are unchanged. Shared role selection adds separate tutor/continueTutor locale keys, labels the role Tutor, and navigates to /teacher/portal?step=welcome. The existing Create tutor account and I already have an account links still enter the existing register/sign-in workflow. Existing auth/registration handlers, required fields and step validation were retained.

Styles live in apps/web/src/_teacher-auth-light.scss and are scoped to ur-tutor-portal .tutor-light-auth. Desktop registration fields use two columns; narrower layouts stack. Tablet/mobile login art uses contain sizing so faces are not cropped. Registration/OTP steps retain their existing progression. No dashboard, Student or Admin theme change is included.

Browser evidence: clicked Continue as Tutor, observed the welcome account-choice page, followed existing-account link to Tutor Sign In and Create tutor account link to Tutor Registration. Welcome/sign-in/register were checked at 1366x900, 768x1024 and 390x844: white page background, no horizontal overflow, loaded tutor artwork and no browser console errors. Registration heading contrast and desktop two-column alignment were checked. No credentials, OTP or agreement were submitted. Production build and full regression results are reported in the task completion.

New generated project assets (originals retained under Codex generated_images):

- apps/web/public/teacher-premium/tutor-login-light.png
- apps/web/public/teacher-premium/tutor-register-light.png

Exact login artwork prompt:

> Premium polished 3D editorial illustration for a Sri Lankan tutor platform authentication screen. Three friendly adult Sri Lankan tutors, woman in elegant royal blue sari, man in pale blue professional shirt, woman in smart white blouse, collaborating around a laptop and open teaching books at a desk. Clearly adult professional teachers, no school uniforms or backpacks. Cobalt and azure blue studio background with subtle shelves, plant and small golden sparkle accents. Portrait composition, people and desk in lower two thirds, complete faces visible, refined natural expressive faces, high-quality dimensional illustration, soft lighting. No text, no letters, no logos, no UI or watermark.

Exact registration artwork prompt (transparent background requested):

> A single friendly adult Sri Lankan woman tutor, elegant royal blue sari with subtle silver border, holding a few teaching books and a slim tablet, confident welcoming smile, full face and upper body completely visible, standing three-quarter pose. Premium polished 3D editorial illustration with natural expressive face, soft studio lighting, refined education brand artwork. Fully transparent background, generous margin around head and hands. No school uniform, no backpack, no students, no text, no letters, no logo, no UI or watermark.

# Changelog

All notable changes to this project will be documented in this file.

## [2.5.3] - 2026-12-21
### Changed
- Added Referer header ($CFG->wwwroot) in remote_fetcher::fetch; effectively, fixed thumbnail issue on Vimeo video with restricted domains.

## [2.5.1] - 2026-12-10
### Added
- Editor: Ctrl/Cmd + click on an interaction in the list selects it, switching bulk editing on if it is off. It no longer opens or plays the interaction.

### Fixed
- Editor: keyboard shortcuts stopped working after clicking the video, a button or a checkbox, until you clicked an empty area.
- Editor: after copying interactions, reopening the editor of the same activity left the keyboard shortcuts, Paste and the clean-up after deleting interactions not working.
- Opened interactions at the bottom, in the drawer or over the video showed a stray browser focus line, cut off by their container. Keyboard focus now shows a ring inside the interaction that follows its rounded corners.
- Showing an interaction below the video could make the video wider, so it ran under the floating toolbar or past the page edge. The video now only narrows to the interaction's width, and the interaction keeps clear of the toolbar too.
- Editor: copied interactions stayed stored after Paste, so Paste stayed on and pasted them again. Pasting now clears them and turns Paste off, in other open editor tabs too.
- Editor: uploading or pasting interactions said they were imported even when every one was skipped, because its type is not enabled on the site or the video already has the one allowed. The editor now says nothing was imported when that happens, and names the skipped interactions and why.
- On a new site installed together with content type add-ons, the built-in interaction types started out disabled. Installing now enables every installed type, as the setting's default does.

### Security
- Editor requests are tied to the activity they were authorised for. Getting, copying, quick-editing and deleting interactions, their logs, the XP override and the report only reach records of that activity, and groups of its course. Copying needs the edit capability; listing another activity's interactions (the Import dialog) needs it in that activity.
- The interaction form and Upload take the activity, course and context from the page, so they can no longer save into, or overwrite an interaction of, another activity.
- Import and Paste copy the stored originals, need edit rights in the activity they come from, and keep only the title and timestamp from the request.
- Course defaults are saved and deleted for the course of the page only; the Import dialog lists the current user's courses, and only activities of courses they can edit.

### Interaction types
Released alongside 2.5.1. Update these too.

- **Skip Segment 1.2.1** (`ivplugin_skipsegment`, 2026121000), security: adding a skip segment saves into the activity of the page only. The activity, course and context come from the server, and only the start, end and completion setting from the request.
- **Annotations 1.8.1** (`local_ivannotation`, 2026120900), security: adding an annotation canvas needs `mod/interactivevideo:edit` in the activity. Before, any logged-in user could add one to any activity and set any of its fields.
- **Playlist 1.6.1** (`local_ivplaylist`, 2026121000), security: adding a playlist needs `mod/interactivevideo:edit` in the activity. The item's fields are set on the server.
- **Analytics 1.4.2** (`local_ivanalytics`, 2026121001), security:
  - Adding an analytics item needs `mod/interactivevideo:edit` in the activity.
  - Viewing progress is saved for the current user and activity only.
  - Reading another user's latest progress needs `mod/interactivevideo:viewreport`.
- **Form 1.7.2** (`local_ivform`, 2026121002), security: downloading submission files needs access to the activity. Another user's submission needs `mod/interactivevideo:viewreport`. Folder and zip names are cleaned.
- **PDF viewer 1.5.1** (`local_ivpdfviewer`, 2026121000), fixed: editing a PDF viewer opens with its stored PDF and audio files, so saving no longer fails with "Required" unless the PDF is uploaded again. Also in Flexbook.
- **Audio track 1.2.1** (`local_ivaudiotrack`, 2026121000), **Quiz 1.3.1** (`local_ivquiz`, 2026121000) and **Video track 1.4.1** (`local_ivvideotrack`, 20261210000), fixed:
  - Saving one of these went through the user's draft area 0. Its files stayed there and were copied onto the next Audio track, Quiz or Video track saved within about 4 days.
  - Each save now uses its own empty draft area, so an item keeps exactly the files its content links to. The Quiz fix also covers Flexbook.
  - Items saved before this update may still hold extra files that nothing displays.

## [2.5] - 2026-11-27
### Added
- New appearance setting: Video watermark. Shows text over the video in a corner, in the format `text|color|opacity|size%|position`. The text scales with the video width, stays on the picture when the video is letterboxed (including fullscreen), lets clicks through, and can include the viewer's details with {fullname}, {firstname}, {lastname}, {username}, {email} and {idnumber}.
- New `getPoster(url)` method on every provider player (all except HTML5 video). It returns the video's poster URL without building a player, so embeds outside the activity (filter_iv) can show a poster before the video loads. Most providers answer through oEmbed or their API; Kinescope and Viostream read the image from the video page, and private SproutVideo videos read it from their embed page.
- New `mod_interactivevideo/player/poster` module with the shared lookups: `fetchThumbnail()` (oEmbed thumbnail), `fetchPage()` (a provider page fetched through Moodle) and `fetchPageImage()` (the page's preview image).
- Bunny Stream and Rutube: playback speed control. A speed picked in the provider's own menu is kept in sync.
- Rutube, Vidyard and Wistia: the captions menu lists the video's caption tracks, and picking one (or none) switches the player's captions.
- Course format support: mTube LI (`format_mtubeli`), alongside mTube.

### Changed
- Interaction forms show the Learning outcomes section only when the activity has outcomes attached.
- Provider metadata fetched through Moodle (`get_from_url`) is cached for an hour in the new `iv_provider_responses` cache, so videos embedded outside the activity are not refetched for every viewer. Failed fetches are not cached.
- Players embedded outside an Interactive Video activity (for example in a page or forum post) can fetch provider metadata and VdoCipher playback details for anyone who can access the course.
- `videos.sproutvideo.com` is on the list of provider hosts Moodle may fetch from.
- PeerTube reads the aspect ratio from the video's API answer (also for HLS-only videos) instead of downloading the video's metadata.
- The search box in the interaction type picker is focused and selected once the dialog has opened.
- Activity cards on the course page lift slightly on hover instead of zooming.

### Fixed
- Inline Interactive Videos appear in the course overview table again, also when the course format shows a course index.
- Bunny Stream: `iframe.mediadelivery.net` and `player.mediadelivery.net` watch, embed and play links are recognised in the activity form and by the plugin's link-type detection. The video no longer autoplays before the player reports ready.
- Panopto: links where `id` is not the first parameter, e.g. `?start=5&id=...`, are recognised.
- Vimeo: channel, group, showcase and unlisted links resolve to the right video, and the player works on pages without the activity's video wrapper (e.g. filter_iv embeds).
- Vidyard and Rutube: caption tracks that share a language can be told apart. Rutube keeps the chosen track when the player applies its own remembered one.
- PeerTube: the video's real aspect ratio is known before the player is ready, so the activity sizes the video correctly.
- SoundCloud and Spotify: several players can share a page; each finds its own iframe.
- DynTube: the video no longer starts playing on load just to read its duration.
- The side panel stays above Moodle's sticky footer.

## [2.4] - 2026-11-10
### Added
- New appearance setting: Show start screen only, open video on play. Outside distraction-free mode, the activity page shows the start screen in a 16:9 frame without loading the video. Play opens the video in a full-viewport popup, and the view is recorded when the popup opens.
- Design system for side panels: colour and size tokens, `iv-panel-*` components and the `mod_interactivevideo/sidepanel_head` template, documented in `docs/design-system.md`. Works with Bootstrap 4 and 5, light, dark and distraction-free modes.

### Changed
- Sound effects are short tones generated in the browser by the new `mod_interactivevideo/sound` module, replacing the alarm, points-awarded and pop audio files. Marking an interaction as not done plays its own sound. The content bank uses the same module.
- Icons and toolbar buttons no longer spin on hover.

### Fixed
- Closing the "Launch in popup" player no longer throws an error when it was opened from the activity name link.
- Dark mode: the user name next to the user picture in the activity header is white.
- Dark mode (Bootstrap 5): the highlighted and deleted rows in the interactions list have dark-mode colours.
- Distraction-free mode on large screens: the video no longer runs under the toolbar buttons when the window is tall for its width. The controller keeps the full width.
- The Cancel button in the Import contents dialog closes it.
- Interactive Video's and Flexbook's styles for buttons, form fields, checkboxes, badges, headings, lists,
  dropdowns and background colours no longer reach Moodle's own page chrome (navbar, drawers, message
  drawer, notifications, footer). They now apply only to the activity's content and its dialogs.
- Side panel segmented controls: an icon and its count or label sit on one centre line.

## [2.3.0] - 2026-10-26
### Added
- New behavior setting: Disable right-clicking and devTools detection to safeguard the video.
- New setting on Richtext interaction type: Upload an audio file to accompany the text.

## [2.2.0] - 2026-10-01
### Added
- **Moodle 5.3 compatibility:** The plugin now supports Moodle 5.3 including BS5's dark mode. The plugin is now compatible with Moodle 5.3's new external plugins API.

## [2.1.0] - 2026-09-22

### Added
- **Outcome links survive copying safely:** An interaction copied or imported into a course
  keeps only the outcome links that course can honour, so a pack from another site cannot
  attach an interaction to an unrelated outcome. Backup and restore continue to remap links
  properly. Attaching an outcome to an activity now queues a rating pass, so learners who
  already have progress are rated without having to attempt the activity again.
- **Outcomes on the report:** A third setting adds an outcome column to the report, showing
  how many of the activity's outcomes each learner has been rated on. Selecting the column
  heading opens a summary of how the learners currently in the table are spread across each
  outcome's scale, and selecting a cell shows that learner's rating on every outcome with
  their result on each interaction feeding it. Both modals name the interactions each
  outcome is rated from. The heading also filters the table by rated or unrated, and the
  footer gives the share of learners rated. Outcome short names are shown in brackets
  throughout. The column costs one extra query for the whole report, whatever the
  number of learners.
- **Outcomes on the start and end screens:** Two new activity settings, in the Outcomes
  section of the activity form, list the outcomes attached to the activity and the learner's
  current rating on each. Where the description (start screen) or the end screen text is
  shown, the list follows it; otherwise the screen shows the list on its own. The list is
  redrawn as the learner completes interactions, so the end screen reflects what they just
  earned.
- **Outcome rating from interactions:** When the site has outcomes enabled, every scored
  interaction form gains an "Outcomes" section listing the outcomes attached to the activity.
  Tick one to rate it from the interaction, either from the learner's score through per-level
  percentage thresholds or as a fixed level awarded on completion (for interactions that only
  track completion). Several interactions may feed one outcome; their levels are averaged,
  weighted by XP. Ratings are written to the outcome grade items whenever progress is saved,
  overridden or deleted, so teachers no longer rate outcomes by hand. Editing a mapping queues
  an ad hoc task (`rate_outcomes`) that re-rates everyone with existing progress. Mappings
  survive backup and restore, and course reset clears the ratings with the completion data.
  The score used is the learner's share of the interaction's XP (the detail's `percent`),
  so an H5P needs "Award partial points" on to be rated from its actual result; without it,
  completing counts as 100 %, as it does for XP.

## [2.0.3] - 2026-09-21

### Added
- **VdoCipher watermark:** New site setting "VdoCipher watermark statement" under Provider APIs.
  The statement is sent as the `annotate` field of every OTP request, so VdoCipher burns the
  viewer's name, email, username, id, address or the date into playback. Same syntax and
  placeholders as the official filter_vdocipher plugin, so one statement serves both.

### Updated
- **VdoCipher playback authorisation:** The OTP is now minted for the viewer on every player load,
  from the same `ajax.php` action the edit form already used, instead of once at authoring time.
  The OTP that used to be stored in the activity URL with a 30 year lifetime is no longer written
  or read, and the TTL is now one hour. Existing activities keep working: the stored dashboard URL
  is all the player needs.

### Fixed
- Use `core_external\*` web service classes (with Moodle 4.0/4.1 aliases) to clear deprecation debugging on Moodle 4.2+.
- Fixed report page crash when disabled or unknown types still appear in allitems; keep prop JSON-parseable.

## [2.0.0] - 2026-09-01

### Added
- **Mux:** New video source driven by the Mux Player web component, so playback keeps Mux Data
  analytics, DRM, signed thumbnails/storyboards, rendition limits and the generated poster image.
  Paste the watch URL (`https://player.mux.com/{playbackId}`); raw HLS links are unchanged.
- **Gumlet:** New video source driven through Gumlet's own player.js fork, which adds playback
  rate control on top of the base Player.js spec. Paste the embed URL
  (`https://play.gumlet.io/embed/{assetId}`) or the watch URL
  (`https://gumlet.tv/watch/{id}`).
- **Spotlightr:** New video source. Paste the account watch URL
  (`https://{account}.cdn.spotlightr.com/watch/{id}`).
- **Additional provider hosts:** Site administration setting for extra hostnames the plugin may
  fetch video metadata from (one per line, `*.` prefix for subdomains). Needed for self-hosted
  providers on a custom domain, such as a Panopto server that is not on panopto.com or panopto.eu.
- **Grade sync:** When grading is switched on, existing XP is written to the gradebook in the
  background. When the grade maximum changes, existing grades are rescaled to keep each learner's
  percentage. Adding or removing interactions still leaves grades alone until the learner next
  attempts the activity.
- **License re-enforcement:** License activation is now required to continue using the paid interaction types. Existing interactions created using the paid interaction types will be gracefully excluded (not removed) until the activation is confirmed.

### Updated
- **Pause on tab inactive:** this option now also protects playback position, which means users cannot seek the video from outside the Interactive Video tab.
- **Partial-credit XP:** earned XP is stored as a decimal, so a scored interaction that awards
  a fraction of its maximum is no longer rounded to an integer.
- **Progress, completion and grade:** XP, completion percentage, completion state and the
  gradebook grade are computed on the server from reachable interactions, not from values the
  player posts. Manual/view interactions always award their configured XP; scored interactions
  are clamped to that maximum. Completion and the activity card use the same reachable-item
  rule (enabled types, start/end window, skip segments), so the three can no longer disagree.
- **Inline activity card:** cards were styled strictly with .path-course-view, which means the visual broke when the cards were added elsewhere like site home. Now, card style no longer binds with .path-course-view.
- **Paid content type activation:** license-server calls use Moodle's HTTP client with short
  timeouts. A failed background repair is not retried on every admin page load; an explicit
  activate/deactivate still contacts the server immediately.
- **Grade scale:** Removed unsupported "Scale" grade type.

### Fixed
- **Video metadata fetches** no longer retrieve arbitrary URLs. Only supported provider hosts
  (plus any extra hosts the administrator has listed) are requested, through Moodle's HTTP
  client and site egress policy. The same constraint applies to iframe oEmbed lookups.
- **Progress and reports:** a learner can only read or write their own progress. Acting on
  another user requires the matching report capability. The instance in the request must be
  the activity the capability was checked against.
- **Start and end times:** a learner viewing the activity can still capture the video duration
  into an empty end time, but cannot narrow the window (which would change completion and
  grade for everyone).
- **Delete own progress:** the server now enforces the "allow deleting own progress" setting,
  rather than only hiding the button.
- **Learner submission files** (log attachments and text areas) are served only to the owner
  or to someone who can view the report.
- **Content bank items** are authorised against the context the item actually lives in, so an
  item from another course cannot be loaded by guessing its id.
- **Interaction import** only instantiates classes a content type actually declares.
- **Signed and tokenised direct links** are detected from the URL path, so a query string no
  longer breaks file-type detection. Example: https://myvideo.com/photosynthesis.m3u8?token=xyz321

## [1.9.4] - 2026-08-11
### Fixed
- Videos were paused on start due to recent changed behavior to prevent learners from playing videos outside the video tab.

### Improved
- Removed empty folders that might cause errors on new installs on some Moodle versions.
- Swapped plugin urls to our new shop page.

## [1.9.3] - 2026-08-01
https://buymeacoffee.com/tsmakara/interactive-video-1-9-3
### Added
- **Pro content type activation:** Establish a shared helper to activate/deactivate paid content types. You can use the paid plugins without activation until Interactive video 2.0 (September 2026).

### Improved
- **Content type manager:** A single modal to enable/disable installed content types and explore available content types.

## [1.9.2] - 2026-07-12
### Updated
- **Play guard:** Prevent video from playing using browser or OS media controls when the tab is invisible. **Previous behavior:** when learners switched the Interactive Video tab in the browser to a different tab, the video was paused automatically if the "Pause video when tab is inactive" was checked. Learners could still use the media controls, such as those on Chrome, to play the video in the background. **New behavior:** When the play event is triggered, the player will first check if the tab is active; if not, the video is paused (still contingent upon the "Pause video when tab is inactive" setting). **Require stronger guards?** Check out the Analytics extension. 😉

### Fixed
- **PeerTube:** Addressed PeerTube video's new requirement for non-zero width wrapper when embedded.

## [1.9.1] - 2026-06-25

### Fixed

- **Report — completion cell clicks:** Restored the pre-1.9 click handler on `.completion-detail` cells (removed the `.cursor-pointer` requirement that blocked Form and other interaction types from opening submission/detail modals).
- **Report — completion detail nav:** The modal opens immediately; the Previous/Next user list is built afterward from row data instead of re-rendering every table cell, so large reports feel much faster.
- **Report — completion detail modal layout:** Max-height spacing for the nav bar applies only when the modal is not fullscreen.

## [1.9] - 2026-06-24

### Added

- **Report — completion detail modal:** When you open a learner’s completion cell, the modal now includes a navigation bar with the participant’s photo/name (opens their Moodle profile in a new tab), **Previous / Next** buttons, and a position counter (e.g. 3/12). Previous/Next follows the learners currently shown in the report (respects filters and sorting).
- **Report — XP override:** Teachers with report edit permission can change earned XP for a completed interaction from that navigation bar. Overridden scores are **highlighted in the report table**, the learner’s **row total XP** updates, and the **gradebook grade** for the activity is recalculated.
- **Course manage — Interaction defaults:** New tab on the course Interactive Video manage page lists saved per-interaction-type defaults for the course and lets you delete individual defaults.
- **Flexbook video segments:** On the segment replay screen, learners get a **Next** button (as well as Replay) to continue to the next interaction according to jump settings.
- **Flexbook drag-and-drop:** Rich text and Content bank interactions created by drag-and-drop now use **course-saved interaction defaults** (XP, completion, display options, etc.) when available.

### Fixed

- The **main video** no longer reacts to play, pause, seek, or end events fired by **embedded interaction players** inside the page.
- **Chapters (Flexbook):** Global interactions are excluded when gathering interactions inside a chapter, so chapter boundaries and gradable counts stay correct.
- **Backup & restore:** Placeholder text in interaction items is decoded after restore (e.g. model viewer “go to interaction” links), so internal navigation works again.
- **Content bank (Flexbook):** New items from drag-and-drop respect course defaults for completion settings instead of always forcing completion on.

## [1.8.3] - 2026-06-16

### Added

- Shared `player/oembed` AMD module for server-side oEmbed fetches through `ajax.php`.
- Exported `getVideoType` from `fb_util` for Flexbook video URL detection.

### Fixed

- Require `mod/interactivevideo:view` capability on the `get_from_url` ajax action.
- Flexbook segment replay now seeks to the segment start and pauses correctly after replay.
- Flexbook `interactionclose` replay handler now targets the correct annotation and guards missing event detail.
- Improved video URL regex coverage (YouTube Shorts/Live, Wistia embed domains, Vimeo player URLs, and more).
- HTML5 video type detection no longer leaves stray `<video>` elements and times out after 3 seconds.
- Video info preview creates a temporary wrapper when `#video-info-wrapper` is absent.
- DynTube, SproutVideo, Vimeo, and Wistia players use the shared oEmbed helper.
- Flexbook interaction iframe width in the editor preview.

## [1.8.2] - 2026-06-10

### Fixed

- Interaction item files were saved to `text1`/`text2`/`text3` file areas instead of `itext1`/`itext2`/`itext3`. Item embedded files belong in `itext*` (backup, copy, and delete already used those areas); `text*` file areas are reserved for learner log payloads. Updated compatible interaction plugins: `local_ivggb`, `local_ivh5pupload`, `local_ivquiz`, `local_ivvrtour`, and `ivplugin_richtext` annotation import copy. Re-upload item files that were saved under the old areas if needed.

## [1.8.1+] - 2026-06-08
- Fixed: duplicate `@param` in `quick_edit_field` phpdoc (CI phpdoc check).

## [1.8.1] - 2026-06-08
- Added a fullscreen toggle for popup interactions.
- Improved Flexbook replay screen behaviour and styling.
- Added Ctrl/Cmd + click shortcuts on custom segment fields to reset start (0) and end (full duration) times.
- Improved report modal titles with interaction type icons.
- Fixed Bootstrap 5 modal detection when `window.M` is unavailable.
- Fixed SCORM teardown when deleting completion data.
- Fixed quick-edit content field draft file handling.
- Updated `plugins.json` subplugin versions.

## [1.8] - 2026-05-26
- Improvement to the report page.
- Fixed: player classes returned `totaltime` inconsistently.
- Refactored content types for flexbook compatibility with shared utilities.

## [1.7.6] - 2026-05-20
- Improve report page performance.
- Fix issue with content bank item where saved state was not restored correctly (on 1.7.5).

## [1.7.5] - 2026-05-15

- Standardize event dispatcher for player classes and set node as target element.
- Add iframe and richtext plugins with utility functions and form elements
- Introduced iframe plugin with utility functions for handling iframe URLs and embedding.
- Added helper class for iframe plugin to manage form elements and preview functionality.
- Created SVG icons for iframe and richtext plugins.
- Implemented richtext plugin with editor support and helper functions for form integration.
- Added Mustache template for flexbook add form to handle video URL input and preview.

## [1.7.4] - 2026-04-26

- Fixed an issue with the "content" text editor where images/media with the same name were not saved correctly.
- Integrated with Flexbook.

## [1.7.3] - 2026-04-22

- Fixed an issue where runInteraction is fired twice when preventskipping is enabled.
- Updated ivplugin_chapter, ivplugin_contentbank, and ivplugin_iframe for Flexbook compatibility.

## [1.7.2] - 2026-04-03

https://buymeacoffee.com/tsmakara/interactive-video-1-7-2

## [1.7.1] - 2026-03-18

- Fixed an issue on BunnyStream player where the getDuration method returned 0 (caused by recent changes to their API).
- Added an option to display the video controls on the editor page.

## [1.7] - 2026-03-13

https://buymeacoffee.com/tsmakara/interactive-video-release-1-7-2026031300

## [1.6.2] - 2026-02-22

https://mod-interactive-video.canny.io/changelog/interactive-video-v162

## [1.6.1] - 2026-02-11

https://mod-interactive-video.canny.io/changelog/interactive-video-16-1

## [1.6.0] - 2026-01-18

https://mod-interactive-video.canny.io/changelog/interactive-video-16-1

## [1.5.4] - 2026-01-06

https://mod-interactive-video.canny.io/changelog/interactive-video-154

## [1.5.3] - 2025-12-15

https://mod-interactive-video.canny.io/changelog/interactive-video-153

## [1.5.2] - 2025-11-27

### Updated

- Improved support for SproutVideo, VioStream, and BunnyStream.

## [1.5.1] - 2025-11-02

https://mod-interactive-video.canny.io/changelog/interactive-video-16

## [1.5.0+] - 2025-10-13

### Fixed

- In Moodle 4.3 and lower, the section parameter takes the section number instead of the section id.

## [1.5.0] - 2025-10-12

https://mod-interactive-video.canny.io/changelog/interactive-video-150

## [1.4.5] - 2025-09-29

https://mod-interactive-video.canny.io/changelog/interactive-video-145

## [1.4.4] - 2025-09-18

https://mod-interactive-video.canny.io/changelog/interactive-video-144

## [1.4.3] - 2025-07-16

https://mod-interactive-video.canny.io/changelog/interactive-video-143

## [1.4.2] - 2025-07-12

https://mod-interactive-video.canny.io/changelog/interactive-video-142

## [1.4.1] - 2025-06-29

https://mod-interactive-video.canny.io/changelog/interactive-video-141

## [1.4.0+] - 2025-06-18

## Fixed

- Minor UI fixes
- Issue when duplicate an interactive video activity

## [1.4.0] - 2025-06-15

https://mod-interactive-video.canny.io/changelog/interactive-video-140

## [1.3.2] - 2025-05-28

## Fixed

- Active interaction on the drawer did not show.
- Content bank item popup was not correctly dismissed.
- Minor UI fixes

## Updated

- Add `setCaption` method to all player types.
- UI and performance/memory improvement.

## [1.3.0] - 2025-05-10

https://mod-interactive-video.canny.io/changelog/interactive-video-130

## [1.2.4] - 2025-04-28

- Minor UI improvements
- Installed interaction types can be downloaded directly from GitHub repos.
- New interaction types: Poll and Form

## [1.2.3] - 2025-04-27

https://mod-interactive-video.canny.io/changelog/interactive-video-123

## [1.2.2] - 2025-04-18

https://mod-interactive-video.canny.io/changelog/interactive-video-v122

## [1.2.1] - 2025-04-12

## Added

- Backward support for Moodle 4.0 for the main plugin and all interaction plugins.

## [1.2.0] - 2025-04-11

## Added

- Support for Moodle 5.0 for main plugin and all interaction plugins.
- Bulk-delete interactions from the editor page.
- PDF Viewer: Ability to set specific pages to display in the viewer, and ability to resume from the last viewed page.
- H5P Upload: Ability to set text direction for H5P content (LTR/RTL). It is still up to the H5P content type to support RTL. The H5P Upload interaction plugin supports custom CSS file in the site settings. Administrators can add custom CSS to target RTL mode. For example: [dir=rtl] .h5p-content {margin-right: 1rem;}.

## Fixed

- When Moodle is installed in subdirectory, the stylesheets are not loaded correctly.

## [1.1.6] - 2025-04-03

### Added

- Implemented `State Saving` for H5P contents. The state will be saved in the database and restored when the user reopens the content.
- Chapters can now be locked.
  See more details in https://mod-interactive-video.canny.io/changelog/interactive-video-v116

### Updated

- Dropping usermodified column from interactivevideo_settings table. This column is not used anymore.

## [1.1.5] - 2025-03-30

https://mod-interactive-video.canny.io/changelog/interactive-video-v115

## [1.1.4] - 2025-03-11

### Updated

- Initial support for RTL.
- Generalize advanced field for interactivevideo_items, allowing plugins to add any field to the advanced object.

## [1.1.3] - 2025-03-07

### Fixed

- Content bank item form missed fields for setting actions after passing grade.

## [1.1.2] - 2025-03-01

https://mod-interactive-video.canny.io/changelog/interactive-video-v112

## [1.1.1] - 2025-02-15

### Fixed

- The action menu was hidden on the activity card in Moodle 4.1.
- Update thirdpartylibs.xml

## [1.1.0] - 2025-02-15

https://mod-interactive-video.canny.io/changelog/interactive-video-v11

## [1.0.3] - 2025-01-25

### Fixed

- Player didn't fire `ivplayerReady` event if the browser blocked autoplay.
- Share-moment link included `embed=1` if the link was created from the modal.
- `onPaused` method was not implemented on `beforeunload` event, resulting in the watched time not being saved.

### Updated

- Spotify player sometimes shows the preview version of the music tracks depending on the browser and user login. In this case, the interactions might be cut off. So, when the player is in preview mode, users will now get an error message before the player is destroyed.
- Kill all client-side background processes and event listener if the video is invisible and paused for 30 minutes on view page and 10 minutes on interactions page. If the video already ends, the processes will be killed after 5 minutes of inactivity.
- Get processed data from server only once for each interaction. Processed data will be saved to this.cache object with the annotation id. When the interaction is relaunched in the same session, the cached version will be used; therefore, releasing some burden from the server. This applies to view page only. One interaction page, a new data is fetched everytime the interaction is launched.
- Notify user if the browser blocks autoplay and encourage them to allow it on the current site.
- Kill the interactive video if on Brave browser with autoplay blocked. (We'll re-enable it in the future when Brave browser stops overly blocking the `play` method.)
- Improve ability for other plugins to extend the mod_form and completion conditions/states, and more importantly, make sure removing or disabling the related plugins does not caused any completion issues.
- Improve accuracy in calculting the time spent on interaction. For instance, resume counting when interaction is relaunched and pause counting when interaction is no longer active (e.g. activity closed or video playing).
- Right-click on timestamp on the interaction list to quick-edit the interaction's timestamp. Right-click on the input to set value to the current time.
- Minor accessiblity/UI/UX improvements

### Added

- Two url parameters to control the player appearance: `dm` for dark mode and `df` for distraction-free mode. Example: `https://yourmoodlesite.com/mod/interactivevideo/view.php?id=1&dm=1&df=1`;
- Allow extension plugins to include js methods on the mod_form. To enable this, the plugin must add an element on the mod_form with the class '.requirejs' and the data attribute `data-plugin` value as the amd module name. Example: `<div class="requirejs" data-plugin="local_ivanalytics/main"></div>`. The plugin must implement the method `mform` to add the required js code.
- `convertHMSToSeconds` in the base class to convert HH:MM:SS/MM:SS/SS to seconds.
- Ability to lock the top navigation when watching the video on a modal on the course page.
- `checkautoplay` to pre-check if the browser allows autoplay video on mute. Use `player.allowAutoplay` to check.
- New events: `interactionrefresh` (after the refresh button is clicked), `iv:autoplayBlocked` (as soon as the player method `load` runs.)
- `active` class to `#message` element of the current/visible interaction.

## [1.0.2] - 2025-01-17

### Fixed

- Custom start time for Spotify episode
- Timestamp column width is not respected on Safari.
- `Totaltime` is undefined in some circumstances.
- When the video restarts, the annotation that has `timestamp=starttime` is skipped.
- Individual completion record is not deleted from the report page on Moodle 4.1.
- Rumble's `isPlaying` method always returns true.

### Updated

- Improve error handling: remove/hide elements above the video to show the error screen (e.g. YouTube video no longer available)
- Only get `posterImage` and title when on editing form (`opts.editform`)
- If the video is already paused, do not pause again if not necessary.
- Reset `viewAnno` when the video restarts.
- Increase frequency for Spotify and PeerTube since their time update interval is longer than others.
- PeerTube: use `playbackStatusChange` to check/dispatch the pause state.
- PeerTube: ensure video resets to start time before dispatching `iv:playerReady`.
- Wistia: get annotation data from the database only after the password is validated.

## [1.0.1] - 2025-01-14

### Fixed

- Dailymotion video and SoundCloud audio played from the start after ended.
- iv:playerReady fired twice for Wistia video when password-protected.
- Destroy method didn't work correctly on SoundCloud/Spotify.

### Updated

- Resize player iframe for SoundCloud/Spotify.
- Add player type to body class.
- Add a key icon to the poster image on the card if video is password-protected
- Only auto update the video end time if it is 0 or undefined.

## [1.0] - 2025-01-13 - First Stable

### Added

- Support for Panopto, Spotify, PeerTube, Kinescope, SproutVideo, Rutube, and Rumble (Site admin must select them in the site settings to enable them.)
- Support for different video visibility options including unlisted, private, and password protected (subject to video providers).
- New appearance setting: Square poster image. If your poster image is a square, check this option to display it nicely on the activity card.
- Tutorial video for each interaction type.
- Quality change, fast-forward and rewind buttons on editor timeline.
- Full Privacy API implementation.
- New placeholder columns in interactivevideo_items table: intg1, intg2 and intg3.
- New column in interactivevideo_completion: lastviewed for last watched timestamp.
- New site settings: defaulttheme, disablecustomtime and videosharinginstructions

### Fixed

- Column names "start" and "end" are reserved keywords in mySQL, Oracle, and postgreSQL. Changed to "starttime" and "endtime" respectively.
- Fixed SQL in backup API for postgreSQL support.
- Skipped segment at the end of the video prevents displaying end screen and onEnded event.
- "requiremintime" column not backed up.
- When "enabled video types" setting is set to html5video and videolink, the URL input on the mod_form is hidden.
- Endscreen is not shown on some occassion.
- Interactions repeatedly open if they are put too close to one another (e.g. 0.1s).
- Many minor fixes

### Updated

- Add title attribute to buttons for accessibility improvement
- Use "gradebookroles" for report. Previously, it was set to roleid=5.
- Update query for group report to include only users in "gradebookroles".
- Prevent autoplaying if start screen has content.
- Interaction drawer is removed when video is replayed.
- Save lastviewed time in interactivevideo_completion rather than browser's cache.
- On activity editing form, right-click on start time or end time to set the value to the current video time.
- On activity editing form, when changing the start time or end time, the video will seek to the specified timestamp.
- Update player scripts to ensure video state is updated (e.g. isEnded,isPaused,isPlaying) as quickly as possible.
- Ensure video is paused before launching interaction. Player must return isPaused = true or isPlaying = false;
- Performance/memory improvement on playback.
- Set component=mod_interactivevideo on H5P player to enable H5PIntegration.reportingIsEnabled.
- Change vimeo regex to allow more URL variations such as custom URL (e.g. vimeo.com/{username}/{customtext}).

## [RC0.2] - 2024-11-12

### Added

- Closed caption/subtitle for Vimeo, Dailymotion, and YouTube.
- Set video quality for Vimeo (only works with videos from PRO+).
- Bulk create interactive video activities by drag-n-dropping a CSV file on course page. CSV file must contain at least the videourl column.
- Support for left sidebar if plugin implements it. (hassidebar class to the body)
- New language (PT_BR) contributed by @eduardokraus

### Fixed

- If grade set to 0, update_grade method will create an endless loop until memory runs out.
- Dailymotion autoplay behavior.
- Other bugs fix.

### Update

- When saving progress, only update grade if grademax isn't 0 and gradeinstance exists.
- When video start and end time are incorrect for some reason (e.g. < 0, > duration, start >= end, end == 0), update start and end columns in the interactivevideo table on first access.
- Styling improvements.

## [RC0.1] - 2024-11-01

### First release

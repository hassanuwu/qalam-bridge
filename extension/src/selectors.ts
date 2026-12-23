// All Qalam selectors live here (AGENTS.md). Each one comes from a saved page in samples/clean/, never a guess.

// /student/attendance: one link per course. The ids change every term, so they are read, never hard-coded.
export const COURSE_LINK = 'a[href^="/student/course/attendance/"]';

// /student/course/attendance/{id}: the tab names (Lecture, Lab) and their sections, in the same order.
// The page header has another ul.uk-tab (Notifications, Alerts), so match the one connected to #tabs_anim1.
export const SECTION_TABS = 'ul.uk-tab[data-uk-tab*="#tabs_anim1"] > li';
export const SECTION_PANELS = "ul#tabs_anim1 > li";

// Inside a section: rows of <b>label :</b><span>value</span>.
export const SUMMARY_ITEM = "ul.hierarchical_slide17 > li";
export const SUMMARY_COURSE = "Course";
export const SUMMARY_HELD = "Number of classes Conducted";
export const SUMMARY_ATTENDED = "Number of classes Attended";

// Qalam answers with its login page when the sign-in has expired.
export const LOGIN_FORM = 'form[action="/web/login"]';

<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Install time hook for mod_interactivevideo.
 *
 * @package    mod_interactivevideo
 * @copyright  2026 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Post install hook.
 *
 * Normally silent: content type plugins depend on this module, so on a genuinely fresh install
 * none are present yet and there is nothing to report. It matters when this module is reinstalled
 * on a site that already has them.
 */
function xmldb_interactivevideo_install() {
    global $CFG, $OUTPUT;

    // Enable every installed content type, as the setting's default would. Add-ons installed in the same
    // run add themselves to this setting from their own install step, and Moodle applies setting
    // defaults only after all plugins are installed: left empty here, the first add-on would create
    // the list with only itself, and the built-in types would stay off.
    if ((string) get_config('mod_interactivevideo', 'enablecontenttypes') === '') {
        set_config(
            'enablecontenttypes',
            \mod_interactivevideo\local\installed_contenttypes::get_default_enabled(),
            'mod_interactivevideo'
        );
    }

    require_once($CFG->dirroot . '/mod/interactivevideo/db/upgrade.php');
    interactivevideo_report_unactivated_contenttypes($OUTPUT);
}

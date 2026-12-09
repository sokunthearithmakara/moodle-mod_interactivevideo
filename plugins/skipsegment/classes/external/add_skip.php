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

namespace ivplugin_skipsegment\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use mod_interactivevideo\local\external_compat;

defined('MOODLE_INTERNAL') || die;

external_compat::load();

/**
 * Class add_skip
 *
 * @package    ivplugin_skipsegment
 * @copyright  2024 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class add_skip extends external_api {
    /**
     * Describes the parameters for ivplugin_skipsegment_add_skip
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'skipdata' => new external_value(PARAM_TEXT, 'The data of the skip segment'),
            'contextid' => new external_value(PARAM_INT, 'The context id of the skip segment'),
        ]);
    }

    /**
     * Implementation of web service ivplugin_skipsegment_add_skip
     *
     * The activity comes from the checked context. From skipdata only the annotationid, the start
     * (timestamp), the end (title) and hascompletion are used; every other field is set on the server.
     *
     * @param string $skipdata JSON with annotationid, timestamp, title (end time) and hascompletion
     * @param int $contextid The context id of the activity
     * @return array
     */
    public static function execute($skipdata, $contextid) {
        global $DB;
        // Parameter validation.
        $params = self::validate_parameters(self::execute_parameters(), [
            'skipdata' => $skipdata,
            'contextid' => $contextid,
        ]);

        $context = \context::instance_by_id($params['contextid'], MUST_EXIST);
        if ($context->contextlevel != CONTEXT_MODULE) {
            throw new \invalid_parameter_exception('contextid must be an activity context');
        }
        self::validate_context($context);
        require_capability('mod/interactivevideo:edit', $context);

        $cm = get_coursemodule_from_id('interactivevideo', $context->instanceid, 0, false, MUST_EXIST);
        $input = json_decode($params['skipdata'], true);
        if (!is_array($input) || clean_param($input['annotationid'] ?? 0, PARAM_INT) != $cm->instance) {
            throw new \invalid_parameter_exception('annotationid does not match the activity context');
        }

        $data = [
            'title' => clean_param($input['title'] ?? 0, PARAM_FLOAT),
            'timestamp' => clean_param($input['timestamp'] ?? 0, PARAM_FLOAT),
            'hascompletion' => empty($input['hascompletion']) ? 0 : 1,
            'intg1' => 1,
            'intg2' => 1,
            'advanced' => json_encode([
                'visiblebeforecompleted' => '1',
                'visibleaftercompleted' => null,
                'clickablebeforecompleted' => '1',
                'clickableaftercompleted' => null,
                'replaybehavior' => '1',
            ]),
        ];
        $defaults = $DB->get_record(
            'interactivevideo_defaults',
            ['courseid' => $cm->course, 'type' => 'skipsegment'],
            'advanced',
            IGNORE_MISSING
        );
        if ($defaults) {
            $data['advanced'] = $defaults->advanced;
        }
        $data['contextid'] = $context->id;
        $data['cmid'] = $cm->id;
        $data['courseid'] = $cm->course;
        $data['annotationid'] = $cm->instance;
        $data['type'] = 'skipsegment';
        $data['timecreated'] = time();
        $data['timemodified'] = $data['timecreated'];
        $data['id'] = $DB->insert_record('interactivevideo_items', (object)$data);
        return [
            'data' => json_encode($data),
        ];
    }

    /**
     * Describe the return structure for ivplugin_contentbank_getitem
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'data' => new external_value(PARAM_TEXT, 'The data of the skip segment'),
        ]);
    }
}

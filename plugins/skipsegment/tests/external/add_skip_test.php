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

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once($CFG->dirroot . '/webservice/tests/helpers.php');

/**
 * Tests for the ivplugin_skipsegment_add_skip web service.
 *
 * @package    ivplugin_skipsegment
 * @category   test
 * @copyright  2024 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \ivplugin_skipsegment\external\add_skip
 */
final class add_skip_test extends \externallib_advanced_testcase {
    /**
     * Build a course with one interactivevideo activity.
     *
     * @return array [course, instance, cm, context]
     */
    private function setup_activity(): array {
        $course = $this->getDataGenerator()->create_course();
        $generator = $this->getDataGenerator()->get_plugin_generator('mod_interactivevideo');
        $instance = $generator->create_instance(['course' => $course->id]);
        $cm = get_coursemodule_from_instance('interactivevideo', $instance->id, 0, false, MUST_EXIST);
        $context = \context_module::instance($cm->id);
        return [$course, $instance, $cm, $context];
    }

    /**
     * Call the web service the way the AJAX layer does.
     *
     * @param array $data The decoded skipdata payload.
     * @param int $contextid The context id.
     * @return array The decoded data of the new item.
     */
    private function call(array $data, int $contextid): array {
        $result = add_skip::execute(json_encode($data), $contextid);
        $result = \core_external\external_api::clean_returnvalue(add_skip::execute_returns(), $result);
        return json_decode($result['data'], true);
    }

    /**
     * An editing teacher can add a skip segment; ids come from the context and extra fields are ignored.
     */
    public function test_teacher_can_add_and_extra_fields_are_ignored(): void {
        global $DB;
        $this->resetAfterTest();
        [$course, $instance, $cm, $context] = $this->setup_activity();
        [$othercourse, , $othercm, $othercontext] = $this->setup_activity();
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
        $this->setUser($teacher);

        $item = $this->call([
            'annotationid' => $instance->id,
            'timestamp' => 12.5,
            'title' => 17.5,
            'hascompletion' => 1,
            'contextid' => $othercontext->id,
            'cmid' => $othercm->id,
            'courseid' => $othercourse->id,
            'content' => 'injected',
            'xp' => 500,
        ], $context->id);

        $record = $DB->get_record('interactivevideo_items', ['id' => $item['id']], '*', MUST_EXIST);
        $this->assertEquals($context->id, $record->contextid);
        $this->assertEquals($cm->id, $record->cmid);
        $this->assertEquals($course->id, $record->courseid);
        $this->assertEquals($instance->id, $record->annotationid);
        $this->assertEquals('skipsegment', $record->type);
        $this->assertEquals(12.5, (float) $record->timestamp);
        $this->assertEquals(17.5, (float) $record->title);
        $this->assertEquals(1, (int) $record->hascompletion);
        $this->assertEmpty($record->content);
        $this->assertEquals(0, (int) $record->xp);
    }

    /**
     * A student cannot add a skip segment.
     */
    public function test_student_cannot_add(): void {
        $this->resetAfterTest();
        [$course, $instance, , $context] = $this->setup_activity();
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'student'));

        $this->expectException(\required_capability_exception::class);
        $this->call(['annotationid' => $instance->id, 'timestamp' => 1, 'title' => 6], $context->id);
    }

    /**
     * A teacher cannot target another activity by passing a mismatched annotationid.
     */
    public function test_mismatched_annotationid_is_rejected(): void {
        $this->resetAfterTest();
        [$course, , , $context] = $this->setup_activity();
        [, $otherinstance] = $this->setup_activity();
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'editingteacher'));

        $this->expectException(\invalid_parameter_exception::class);
        $this->call(['annotationid' => $otherinstance->id, 'timestamp' => 1, 'title' => 6], $context->id);
    }

    /**
     * A context that is not an activity context is rejected.
     */
    public function test_course_context_is_rejected(): void {
        $this->resetAfterTest();
        [$course, $instance] = $this->setup_activity();
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'editingteacher'));

        $this->expectException(\invalid_parameter_exception::class);
        $coursecontext = \context_course::instance($course->id);
        $this->call(['annotationid' => $instance->id, 'timestamp' => 1, 'title' => 6], $coursecontext->id);
    }
}

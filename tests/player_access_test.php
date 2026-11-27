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

namespace mod_interactivevideo;

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once($CFG->dirroot . '/mod/interactivevideo/locallib.php');

/**
 * Player lookups are allowed in the activity and anywhere in a course the user can access.
 *
 * @package    mod_interactivevideo
 * @category   test
 * @copyright  2026 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversMethod(\interactivevideo_util::class, 'require_player_access')]
final class player_access_test extends \advanced_testcase {
    /**
     * An enrolled student may use the lookups in a non-IV module of their course, e.g. a page.
     */
    public function test_enrolled_user_in_other_module(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $this->setUser($student);

        \interactivevideo_util::require_player_access(\context_module::instance($page->cmid));
        \interactivevideo_util::require_player_access(\context_course::instance($course->id));
        $this->addToAssertionCount(2);
    }

    /**
     * The module capability alone is enough in an Interactive Video activity.
     */
    public function test_capability_in_activity(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $iv = $this->getDataGenerator()->create_module('interactivevideo', ['course' => $course->id]);
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $this->setUser($student);

        \interactivevideo_util::require_player_access(\context_module::instance($iv->cmid));
        $this->addToAssertionCount(1);
    }

    /**
     * A user who cannot access the course is refused.
     */
    public function test_refused_outside_course(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        $this->setUser($this->getDataGenerator()->create_user());

        $this->expectException(\required_capability_exception::class);
        \interactivevideo_util::require_player_access(\context_module::instance($page->cmid));
    }

    /**
     * A context outside any course (e.g. the dashboard) needs the capability itself.
     */
    public function test_refused_in_user_context(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $this->setUser($user);

        $this->expectException(\required_capability_exception::class);
        \interactivevideo_util::require_player_access(\context_user::instance($user->id));
    }
}

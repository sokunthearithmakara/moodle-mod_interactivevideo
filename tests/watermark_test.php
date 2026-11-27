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

use mod_interactivevideo\local\watermark;

/**
 * Tests for the site-wide video watermark.
 *
 * @package    mod_interactivevideo
 * @copyright  2026 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \mod_interactivevideo\local\watermark
 * @covers     \mod_interactivevideo\admin_setting_watermark
 */
final class watermark_test extends \advanced_testcase {
    /**
     * A well-formed value is split into its parts.
     */
    public function test_parse_valid(): void {
        $this->assertSame([
            'text' => 'Acme Ltd',
            'color' => '#ffffff',
            'opacity' => 0.5,
            'size' => 3.0,
            'position' => 'right-bottom',
        ], watermark::parse(' Acme Ltd | #FFFFFF | 0.5 | 3% | right-bottom '));
    }

    /**
     * A pipe in the text is kept; opacity above 1 is read as a percentage.
     */
    public function test_parse_pipe_in_text_and_percent_opacity(): void {
        $result = watermark::parse('A | B|rgba(0, 0, 0, 0.5)|40|2.5|left-top');
        $this->assertSame('A | B', $result['text']);
        $this->assertSame('rgba(0, 0, 0, 0.5)', $result['color']);
        $this->assertSame(0.4, $result['opacity']);
        $this->assertSame(2.5, $result['size']);
    }

    /**
     * Data provider for invalid values.
     *
     * @return array
     */
    public static function invalid_provider(): array {
        return [
            'empty' => [''],
            'too few parts' => ['text|#fff|0.5|3%'],
            'no text' => ['|#fff|0.5|3%|left-top'],
            'bad color' => ['text|red;background:url(x)|0.5|3%|left-top'],
            'bad opacity' => ['text|#fff|abc|3%|left-top'],
            'opacity too high' => ['text|#fff|150|3%|left-top'],
            'zero size' => ['text|#fff|0.5|0%|left-top'],
            'bad size' => ['text|#fff|0.5|3px|left-top'],
            'bad position' => ['text|#fff|0.5|3%|center'],
        ];
    }

    /**
     * Invalid values are rejected by the parser and by the admin setting.
     *
     * @dataProvider invalid_provider
     * @param string $value The setting value.
     */
    public function test_parse_invalid(string $value): void {
        global $CFG;
        require_once($CFG->libdir . '/adminlib.php');
        $this->assertNull(watermark::parse($value));

        $setting = new admin_setting_watermark('mod_interactivevideo/watermark', 'w', 'w', '', PARAM_RAW_TRIMMED);
        if ($value === '') {
            $this->assertTrue($setting->validate($value));
        } else {
            $this->assertSame(get_string('watermark_invalid', 'mod_interactivevideo'), $setting->validate($value));
        }
    }

    /**
     * Placeholders are replaced with the viewer's details; nothing is returned when unset.
     */
    public function test_for_user(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user([
            'firstname' => 'Jane',
            'lastname' => 'Doe',
            'username' => 'jdoe',
            'email' => 'jane@example.com',
            'idnumber' => 'S1',
        ]);

        $this->assertNull(watermark::for_user($user));

        set_config('watermark', '{fullname} ({username}) {email} {idnumber}|white|0.3|4%|left-bottom', 'mod_interactivevideo');
        $result = watermark::for_user($user);
        $this->assertSame('Jane Doe (jdoe) jane@example.com S1', $result['text']);
        $this->assertSame('left-bottom', $result['position']);
    }
}

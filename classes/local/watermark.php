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

namespace mod_interactivevideo\local;

/**
 * Site-wide video watermark: parses the admin setting and builds the player's template context.
 *
 * The setting follows the pattern text|color|opacity|size%|position.
 *
 * @package    mod_interactivevideo
 * @copyright  2026 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class watermark {
    /** @var string[] Allowed positions. */
    const POSITIONS = ['left-top', 'left-bottom', 'right-top', 'right-bottom'];

    /** @var string[] Placeholders replaced with the viewer's details. */
    const PLACEHOLDERS = ['fullname', 'firstname', 'lastname', 'username', 'email', 'idnumber'];

    /**
     * Parse a watermark definition.
     *
     * The last four fields are color, opacity, size and position; everything before them is the
     * text, so the text itself may contain a pipe.
     *
     * @param string $raw The setting value.
     * @return array|null Keys text, color, opacity, size, position; null when empty or invalid.
     */
    public static function parse(string $raw): ?array {
        $parts = explode('|', trim($raw));
        if (count($parts) < 5) {
            return null;
        }
        [$color, $opacity, $size, $position] = array_map('trim', array_splice($parts, -4));
        $text = trim(implode('|', $parts));
        if ($text === '') {
            return null;
        }

        $color = strtolower($color);
        if (
            !preg_match('/^#[0-9a-f]{3,8}$/', $color)
            && !preg_match('/^[a-z]+$/', $color)
            && !preg_match('/^(rgb|rgba|hsl|hsla)\([0-9.,%\s\/]+\)$/', $color)
        ) {
            return null;
        }

        $opacity = rtrim($opacity, '%');
        if (!is_numeric($opacity)) {
            return null;
        }
        $opacity = (float) $opacity;
        if ($opacity > 1) {
            // Read values above 1 as a percentage.
            $opacity = $opacity / 100;
        }
        if ($opacity < 0 || $opacity > 1) {
            return null;
        }

        if (!preg_match('/^(\d+(?:\.\d+)?)%?$/', $size, $matches)) {
            return null;
        }
        $size = (float) $matches[1];
        if ($size <= 0 || $size > 100) {
            return null;
        }

        $position = strtolower($position);
        if (!in_array($position, self::POSITIONS, true)) {
            return null;
        }

        return [
            'text' => $text,
            'color' => $color,
            'opacity' => $opacity,
            'size' => $size,
            'position' => $position,
        ];
    }

    /**
     * Template context for the configured watermark, with placeholders filled in for a user.
     *
     * @param \stdClass $user The viewer.
     * @return array|null Context for the annotationcanvas template, or null when not configured.
     */
    public static function for_user(\stdClass $user): ?array {
        $watermark = self::parse((string) get_config('mod_interactivevideo', 'watermark'));
        if ($watermark === null) {
            return null;
        }
        $replacements = [];
        foreach (self::PLACEHOLDERS as $field) {
            $value = $field === 'fullname' ? fullname($user) : (string) ($user->$field ?? '');
            $replacements['{' . $field . '}'] = $value;
        }
        $watermark['text'] = strtr($watermark['text'], $replacements);
        return $watermark;
    }
}

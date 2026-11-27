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

use mod_interactivevideo\local\remote_fetcher;

/**
 * Provider metadata for the players is served from the cache once fetched.
 *
 * @package    mod_interactivevideo
 * @category   test
 * @copyright  2026 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversMethod(remote_fetcher::class, 'fetch_cached')]
final class provider_response_cache_test extends \advanced_testcase {
    /**
     * A cached response is returned without a request.
     */
    public function test_cached_response_is_served(): void {
        $this->resetAfterTest();
        $url = 'https://soundcloud.com/oembed?format=json&url=https%3A%2F%2Fsoundcloud.com%2Fforss%2Fflickermood';
        \cache::make('mod_interactivevideo', 'iv_provider_responses')->set(sha1($url), '{"title":"cached"}');

        $this->assertSame('{"title":"cached"}', remote_fetcher::fetch_cached($url, remote_fetcher::get_provider_hosts()));
    }

    /**
     * The allow list is checked before the cache, so a cached entry cannot bypass it.
     */
    public function test_disallowed_host_refused(): void {
        $this->resetAfterTest();
        $url = 'https://example.com/secret';
        \cache::make('mod_interactivevideo', 'iv_provider_responses')->set(sha1($url), 'cached');

        $this->expectException(\moodle_exception::class);
        remote_fetcher::fetch_cached($url, remote_fetcher::get_provider_hosts());
    }
}

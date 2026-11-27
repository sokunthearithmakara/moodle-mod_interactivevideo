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
 * Poster lookups shared by the players.
 *
 * @module     mod_interactivevideo/player/poster
 * @copyright  2026 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import $ from 'jquery';
import fetchOembed from 'mod_interactivevideo/player/oembed';

/**
 * Fetch the thumbnail an oEmbed answer names.
 *
 * @param {string} url The provider oEmbed URL.
 * @return {Promise<string>} The thumbnail URL, or '' when there is none.
 */
export const fetchThumbnail = async(url) => {
    try {
        const data = await fetchOembed(url);
        return (data && !data.error && data.thumbnail_url) || '';
    } catch (e) {
        return '';
    }
};

/**
 * Fetch a provider's web page, through Moodle.
 *
 * @param {string} url The page URL.
 * @return {Promise<string>} The HTML, or '' when it could not be read.
 */
export const fetchPage = async(url) => {
    try {
        const html = await $.ajax({
            url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php',
            type: 'POST',
            dataType: 'text',
            data: {
                action: 'get_from_url',
                contextid: M.cfg.contextid,
                url,
                sesskey: M.cfg.sesskey,
            }
        });
        return typeof html === 'string' ? html : '';
    } catch (e) {
        return '';
    }
};

/**
 * Read the image a web page shares (og:image), through Moodle.
 *
 * @param {string} url The page URL.
 * @return {Promise<string>} The image URL, or '' when there is none.
 */
export const fetchPageImage = async(url) => {
    try {
        const html = await fetchPage(url);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const meta = doc.querySelector('meta[property="og:image"], meta[name="og:image"], meta[name="twitter:image"]');
        return (meta && meta.getAttribute('content')) || '';
    } catch (e) {
        return '';
    }
};

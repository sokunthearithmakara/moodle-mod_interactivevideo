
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
 * Bunny Stream Player class
 * Doc: https://docs.bunny.net/stream/playback-api#methods
 * @module     mod_interactivevideo/player/bunnystream
 * @copyright  2024 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {dispatchEvent} from 'core/event_dispatcher';
import $ from 'jquery';
import allowAutoplay from 'mod_interactivevideo/player/checkautoplay';
import {fetchThumbnail} from 'mod_interactivevideo/player/poster';

var player = {};
class BunnyStream {
    /**
     * Constructor of the bunnystream player.
     */
    constructor() {
        this.useAnimationFrame = false;
        this.type = 'bunnystream';
        this.frequency = 0.25;
        this.support = {
            hideControls: false,
            playbackrate: true,
            quality: false,
        };
    }

    /**
     * Find the poster of a video without building a player.
     *
     * @param {string} url
     * @return {Promise<string>} The poster URL, or '' when there is none.
     */
    async getPoster(url) {
        return fetchThumbnail(`https://video.bunnycdn.com/OEmbed?url=${encodeURIComponent(url)}`);
    }

    async getInfo(url, node) {
        this.node = node;
        const _this = this;
        let self = this;

        // URL: https://iframe.mediadelivery.net/embed/501013/66a7eb77-5878-4fde-8dc0-926a3c7f51bf
        // URL: https://iframe.mediadelivery.net/watch/501013/66a7eb77-5878-4fde-8dc0-926a3c7f51bf
        // URL: https://player.mediadelivery.net/embed/501013/66a7eb77-5878-4fde-8dc0-926a3c7f51bf?autoplay=1

        let regex = /https?:\/\/(?:iframe|player)\.mediadelivery\.net\/(?:embed|watch|play)\/\d+\/([a-zA-Z0-9-]+)/i;
        var match = regex.exec(url);
        var videoId = match ? match[1] : null;
        this.videoId = videoId;

        // Get data from oembed.
        let oembedUrl = `https://video.bunnycdn.com/OEmbed?url=${encodeURIComponent(url)}`;

        let data = await $.ajax({
            url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php',
            type: 'POST',
            dataType: 'text',
            data: {
                action: 'get_from_url',
                contextid: M.cfg.contextid,
                url: oembedUrl,
                sesskey: M.cfg.sesskey,
            }
        });

        try {
            data = JSON.parse(data);
        } catch (e) {
            _this.sendEvent('iv:playerError', {error: data}, _this.node);
            return;
        }
        if (!data.title) {
            _this.sendEvent('iv:playerError', {error: data}, _this.node);
            return;
        }

        self.title = data.title;
        self.posterImage = data.thumbnail_url;

        // Replace 'iframe.' with 'player.' in the HTML.
        data.html = data.html.replace(/iframe\./g, 'player.')
            // The oEmbed HTML asks for autoplay. The video would then start before the player
            // API attaches, its play event is missed and the player never reports ready.
            .replace(/([?&])autoplay=true/gi, '$1autoplay=false');
        let $parent = $(`#${node}`).parent();
        $(`#${node}`)
            .replaceWith(data.html);
        $parent.find('iframe').attr('id', node);
        player[node] = new window.playerjs.Player(document.getElementById(node));

        // eslint-disable-next-line consistent-return
        return new Promise((resolve) => {
            player[node].on('ready', () => {
                setTimeout(() => {
                    player[node].getDuration(duration => {
                        resolve({
                            duration: duration,
                            title: self.title,
                            posterImage: self.posterImage,
                        });
                    });
                }, 1000);

            });
        });
    }
    /**
     * Creates an instance of the bunnystream player.
     *
     * @constructor
     * @param {string} url - The URL of the bunnystream video.
     * @param {number} start - The start time of the video in seconds.
     * @param {number} end - The end time of the video in seconds.
     * @param {object} opts - The options for the player.
     */
    async load(url, start, end, opts = {}) {
        const node = opts.node || 'player';
        this.node = node;

        this.allowAutoplay = await allowAutoplay(document.getElementById(node));
        if (!this.allowAutoplay) {
            this.sendEvent('iv:autoplayBlocked', {
                requireVideoBlock: true,
            }, this.node);
        }

        let self = this;

        // URL: https://iframe.mediadelivery.net/embed/501013/66a7eb77-5878-4fde-8dc0-926a3c7f51bf
        // URL: https://iframe.mediadelivery.net/watch/501013/66a7eb77-5878-4fde-8dc0-926a3c7f51bf
        // URL: https://player.mediadelivery.net/embed/397733/9ab497c4-557a-4ed1-b2b8-a0693fdff84f
        let regex = /https?:\/\/(?:iframe|player)\.mediadelivery\.net\/(?:embed|watch|play)\/\d+\/([a-zA-Z0-9-]+)/i;
        var match = regex.exec(url);
        var videoId = match ? match[1] : null;
        this.videoId = videoId;

        // Get data from oembed.
        let oembedUrl = `https://video.bunnycdn.com/OEmbed?url=${encodeURIComponent(url)}`;

        let data = await $.ajax({
            url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php',
            type: 'POST',
            dataType: 'text',
            data: {
                action: 'get_from_url',
                contextid: M.cfg.contextid,
                url: oembedUrl,
                sesskey: M.cfg.sesskey,
            }
        });

        try {
            data = JSON.parse(data);
        } catch (e) {
            this.sendEvent('iv:playerError', {error: data}, this.node);
            return;
        }

        if (!data.title) {
            this.sendEvent('iv:playerError', {error: data}, this.node);
            return;
        }

        self.title = data.title;
        self.posterImage = data.thumbnail_url;
        self.aspectratio = data.width / data.height;

        // Replace 'iframe.' with 'player.' in the HTML.
        data.html = data.html.replace(/iframe\./g, 'player.')
            // The oEmbed HTML asks for autoplay. The video would then start before the player
            // API attaches, its play event is missed and the player never reports ready.
            .replace(/([?&])autoplay=true/gi, '$1autoplay=false');

        let $parent = $(`#${node}`).parent();
        $(`#${node}`)
            .replaceWith(data.html);
        $parent.find('iframe').attr('id', node);
        $parent.removeClass('d-none w-0');
        $('.video-block, #video-block').remove();
        player[node] = new window.playerjs.Player(document.getElementById(node));
        self.rate = 1;

        player[node].on('ready', () => {
            self.start = start || 0;
            if (player[node].supports("method", "mute")) {
                player[node].mute();
            }

            player[node].play(); // We need to play the video to get the duration.

            player[node].on('play', () => {
                setTimeout(() => {

                    player[node].getDuration(duration => {
                        self.seek(self.start);
                        player[node].pause();
                        let totaltime = Number(duration.toFixed(2)) - self.frequency;
                        end = !end ? totaltime : Math.min(end, totaltime);
                        end = Number(end.toFixed(2));
                        self.end = end;
                        self.totaltime = Number(totaltime.toFixed(2));
                        self.duration = self.end - self.start;
                        self.sendEvent('iv:playerReady', null, self.node);
                        if (player[node].supports("method", "mute")) {
                            player[node].unmute();
                        }

                        player[node].off('play');

                        player[node].on('play', () => {
                            self.paused = false;
                            self.ended = false;
                            self.sendEvent('iv:playerPlay', null, self.node);
                        });
                    });
                }, 3000);
            });

            player[node].on('pause', () => {
                self.paused = true;
                self.sendEvent('iv:playerPaused', null, self.node);
            });

            player[node].on('ended', () => {
                self.ended = true;
                self.sendEvent('iv:playerEnded', null, self.node);
            });

            player[node].on('timeupdate', (data) => {
                self.sendEvent('iv:playerPlaying', {time: data.seconds, rate: self.rate}, self.node);
                if (data.seconds >= self.end) {
                    self.ended = true;
                    player[node].pause();
                    self.sendEvent('iv:playerEnded', null, self.node);
                }
                if (data.seconds < self.start) {
                    self.seek(self.start);
                }
            });

            player[node].on('seeked', () => {
                player[node].getCurrentTime(value => {
                    self.sendEvent('iv:playerSeek', {time: value}, self.node);
                });

            });

            // Not in the player.js standard; Bunny's player sends it, with the new rate,
            // also when the viewer picks a speed in the player's own menu.
            player[node].on('playbackratechange', (rate) => {
                self.rate = Number(rate) || 1;
                self.sendEvent('iv:playerRateChange', {rate: self.rate}, self.node);
            });
        });
    }

    /**
     * Play the video
     * @return {Void}
     */
    play() {
        if (!player[this.node]) {
            return;
        }
        player[this.node].play();
        this.paused = false;
    }
    /**
     * Pause the video
     * @return {Void}
     */
    pause() {
        if (!player[this.node]) {
            return;
        }
        player[this.node].pause();
        this.paused = true;
    }
    /**
     * Stop the video
     * @param {Number} starttime
     * @return {Void}
     */
    stop(starttime) {
        if (!player[this.node]) {
            return;
        }
        player[this.node].setCurrentTime(starttime);
        player[this.node].pause();
    }
    /**
     * Seek the video to a specific time
     * @param {Number} time
     * @return {Promise<Boolean>}
     */
    seek(time) {
        if (!player[this.node]) {
            return time;
        }

        return new Promise((resolve) => {
            player[this.node].getCurrentTime(value => {
                let currentTime = value;
                this.sendEvent('iv:playerSeekStart', {time: currentTime}, this.node);
                this.ended = false;
                player[this.node].setCurrentTime(time, true);
                resolve(true);
            });
        });
    }
    /**
     * Get the current time of the video
     * @return {Number}
     */
    getCurrentTime() {
        if (!player[this.node]) {
            return 0;
        }
        return new Promise((resolve) => {
            player[this.node].getCurrentTime(value => resolve(value));
        });
    }
    /**
     * Get the duration of the video
     * @return {Number}
     */
    getDuration() {
        if (!player[this.node]) {
            return 0;
        }
        const totaltime = Number(this.totaltime);
        if (Number.isFinite(totaltime)) {
            return totaltime;
        }
        return new Promise(resolve => {
            player[this.node].getDuration(value => resolve(value));
        });
    }
    /**
     * Check if the video is paused
     * @return {Boolean}
     */
    isPaused() {
        if (!player[this.node]) {
            return true;
        }
        return new Promise((resolve) => {
            player[this.node].getPaused(value => resolve(value === true));
        });
    }
    /**
     * Check if the video is playing
     * @return {Boolean}
     */
    isPlaying() {
        if (!player[this.node]) {
            return false;
        }
        return new Promise((resolve) => {
            player[this.node].getPaused(value => resolve(value === false));
        });
    }
    /**
     * Check if the video is ended
     * @return {Boolean}
     */
    isEnded() {
        if (!player[this.node]) {
            return false;
        }
        return this.ended;
    }
    /**
     * Get the aspect ratio of the video
     * @return {Number}
     */
    ratio() {
        if (!player[this.node]) {
            return 16 / 9;
        }
        return this.aspectratio;
    }
    /**
     * Destroy the player
     * @return {Void}
     */
    destroy() {
        $(`#${this.node}`).remove();
        player[this.node] = null;
        this.sendEvent('iv:playerDestroyed', null, this.node);
    }
    /**
     * Get the state of the player
     * @return {Number}
     */
    getState() {
        if (!player[this.node]) {
            return 'paused';
        }
        return new Promise((resolve) => {
            player[this.node].getPaused(value => resolve(value ? 'paused' : 'playing'));
        });
    }
    /**
     * Set playback rate of the video
     * @param {Number} rate
     */
    setRate(rate) {
        if (!player[this.node]) {
            return rate;
        }
        // The embed.ly client lists only the player.js standard methods, so send it directly.
        player[this.node].send({method: 'setPlaybackRate', value: Number(rate)});
        return rate;
    }

    /**
     * Get playback rate of the video
     * @return {Number}
     */
    getRate() {
        return this.rate || 1;
    }

    /**
     * Mute the video
     */
    mute() {
        if (!player[this.node]) {
            return;
        }
        player[this.node].mute();
        player[this.node].setVolume(0);
        this.muted = true;
        this.sendEvent('iv:playerVolumeChange', {volume: 0}, this.node);
    }
    /**
     * Unmute the video
     */
    unMute() {
        if (!player[this.node]) {
            return;
        }
        player[this.node].unmute();
        player[this.node].setVolume(100);
        this.muted = false;
        this.sendEvent('iv:playerVolumeChange', {volume: 1}, this.node);
    }

    isMuted() {
        if (!player[this.node]) {
            return false;
        }
        return new Promise((resolve) => {
            player[this.node].getMuted(value => resolve(value));
        });
    }
    /**
     * Get the original player object
     */
    originalPlayer() {
        return player[this.node];
    }

    /**
     * Set subtitle
     * @param {string} track language code
     */
    setCaption(track) {
        if (!player[this.node]) {
            return null;
        }
        return track;
    }

    /**
     * Helper to dispatch events safely.
     * @param {string} name
     * @param {object} details
     * @param {string} elementid
     */
    sendEvent(name, details = null, elementid = null) {
        // eslint-disable-next-line no-nested-ternary
        let el = elementid ? document.getElementById(elementid) : (this.node ? document.getElementById(this.node) : null);
        if (el) {
            dispatchEvent(name, details, el);
        } else {
            dispatchEvent(name, details);
        }
    }

}

export default BunnyStream;

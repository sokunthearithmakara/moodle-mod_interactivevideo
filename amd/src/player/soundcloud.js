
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
 * SoundCloud Player class
 *
 * @module     mod_interactivevideo/player/soundcloud
 * @copyright  2024 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {dispatchEvent} from 'core/event_dispatcher';
import $ from 'jquery';
import allowAutoplay from 'mod_interactivevideo/player/checkautoplay';
import {fetchThumbnail} from 'mod_interactivevideo/player/poster';

var player = {};
class SoundCloud {
    constructor() {
        this.type = 'soundcloud';
        this.frequency = 0.25;
        this.support = {
            hideControls: false,
            playbackrate: false,
            quality: false,
            password: false,
        };
        this.useAnimationFrame = false;
    }
    /**
     * Find the poster of a video without building a player.
     *
     * @param {string} url
     * @return {Promise<string>} The poster URL, or '' when there is none.
     */
    async getPoster(url) {
        return fetchThumbnail('https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(url));
    }

    async getInfo(url, node) {
        this.node = node;

        let self = this;
        const getData = function() {
            return $.ajax({
                url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php',
                type: 'POST',
                dataType: 'text',
                data: {
                    action: 'get_from_url',
                    contextid: M.cfg.contextid,
                    url: 'https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(url),
                    sesskey: M.cfg.sesskey,
                }
            });
        };
        const data = await getData();
        let json = JSON.parse(data);
        self.title = json.title;
        self.posterImage = json.thumbnail_url;
        let ready = false;

        let $parent = $(`#${node}`).parent();
        $(`#${node}`).replaceWith(json.html);
        $parent.find('iframe').attr({
            id: node,
            width: '100%',
            height: '100%',
            allow: 'autoplay; fullscreen;',
            allowfullscreen: 'true',
        });
        return new Promise((resolve) => {
            let SC;
            const callback = function() {
                SC = window.SC || SC;
                player[node] = SC.Widget(node);
                self.player = player[node];
                self.player.bind(window.SC.Widget.Events.READY, function() {
                    self.player.getDuration(function(duration) {
                        self.totaltime = Number((duration / 1000).toFixed(2));
                        ready = true;
                        resolve({
                            duration: self.totaltime,
                            title: self.title,
                            posterImage: self.posterImage,
                        });
                    });
                });

                self.player.bind(window.SC.Widget.Events.PLAY_PROGRESS, function(data) {
                    if (!ready) {
                        return;
                    }

                    let currentTime = data.currentPosition / 1000;
                    self.currentTime = currentTime;
                });
            };

            // Load the IFrame Player API code asynchronously.
            if (!window.SC) {
                var tag = document.createElement('script');
                tag.src = "https://w.soundcloud.com/player/api.js";
                tag.async = true;
                tag.type = 'text/javascript';
                var firstScriptTag = document.getElementsByTagName('script')[0];
                firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
                // Replace the 'player' element with an <iframe> and SoundCloud player
                tag.onload = function() {
                    SC = window.SC;
                    callback();
                };
            } else {
                callback();
            }
        });
    }
    /**
     * Creates an instance of the SoundCloud player.
     *
     * @param {string} url - The URL of the SoundCloud video.
     * @param {number} start - The start time of the video in seconds.
     * @param {number} end - The end time of the video in seconds.
     * @param {object} opts - The options for the player.
     */
    async load(url, start, end, opts = {}) {
        const node = opts.node || 'player';
        this.node = node;
        const _this = this;
        this.allowAutoplay = await allowAutoplay(document.getElementById(node));
        if (!this.allowAutoplay) {
            _this.sendEvent('iv:autoplayBlocked', null, _this.node);
        }
        /**
         * The start time of the video
         * @type {Number}
         * @private
         */
        this.start = start;
        /**
         * The end time of the video
         * @type {Number}
         */
        this.end = end;

        // Documented at https://developers.soundcloud.com/docs/api/html5-widget#parameters
        // e.g https://soundcloud.com/forss/flickermood
        let self = this;
        $('.video-block').remove();
        $('#annotation-canvas').removeClass('d-none w-0');

        const getData = function() {
            return $.ajax({
                url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php', type: 'POST',
                dataType: 'text',
                data: {
                    action: 'get_from_url',
                    contextid: M.cfg.contextid,
                    url: 'https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(url),
                    sesskey: M.cfg.sesskey,
                }
            });
        };
        const data = await getData();
        let json = JSON.parse(data);
        self.title = json.title;
        self.posterImage = json.thumbnail_url;
        self.aspectratio = 16 / 9;
        let ready = false;

        // Find the new iframe through the node's own parent, so several players can share a page.
        const $parent = $(`#${node}`).parent();
        $(`#${node}`).replaceWith(json.html);
        $parent.find('iframe').attr({
            id: node,
            width: '100%',
            height: '100%',
            allow: 'autoplay; fullscreen;',
            allowfullscreen: 'true',
        });
        let SC;
        const callback = function() {
            SC = window.SC || SC;
            player[node] = SC.Widget(node);
            self.player = player[node];
            self.player.bind(window.SC.Widget.Events.READY, function() {
                self.player.getDuration(function(duration) {
                    self.totaltime = Number((duration / 1000).toFixed(2));
                    self.end = end ? Math.min(end, self.totaltime) : self.totaltime;
                    self.currentTime = start;
                    self.ended = false;
                    self.player.seekTo(start * 1000);
                    self.player.pause();
                    ready = true;
                    self.sendEvent('iv:playerReady', null, self.node);
                });
            });

            self.player.bind(window.SC.Widget.Events.PLAY_PROGRESS, function(data) {
                if (!ready) {
                    return;
                }

                let currentTime = data.currentPosition / 1000;
                self.currentTime = currentTime;
                if (self.paused) {
                    return;
                }
                if (!self.ended && currentTime >= self.end) {
                    self.ended = true;
                    self.sendEvent('iv:playerEnded', null, self.node);
                    return;
                }
                if (self.ended || self.currentTime < self.start) {
                    self.ended = false;
                    self.player.seekTo(self.start * 1000);
                }
                self.sendEvent('iv:playerPlaying', {time: currentTime, rate: 1}, self.node);
            });

            self.player.bind(window.SC.Widget.Events.PLAY, function() {
                if (!ready) {
                    return;
                }
                self.paused = false;
                self.sendEvent('iv:playerPlay', null, self.node);
            });

            self.player.bind(window.SC.Widget.Events.PAUSE, function() {
                if (!ready) {
                    return;
                }
                self.paused = true;
                if (self.ended) {
                    return;
                }
                self.sendEvent('iv:playerPaused', null, self.node);
            });

            self.player.bind(window.SC.Widget.Events.FINISH, function() {
                if (!ready) {
                    return;
                }
                self.ended = true;
                self.paused = true;
                self.sendEvent('iv:playerEnded', null, self.node);
            });

            self.player.bind(window.SC.Widget.Events.ERROR, function(data) {
                self.sendEvent('iv:playerError', {error: data}, self.node);
            });
        };

        // Load the IFrame Player API code asynchronously.
        if (!window.SC) {
            var tag = document.createElement('script');
            tag.src = "https://w.soundcloud.com/player/api.js";
            tag.async = true;
            tag.type = 'text/javascript';
            var firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
            // Replace the 'player' element with an <iframe> and SoundCloud player
            tag.onload = function() {
                SC = window.SC;
                callback();
            };
        } else {
            callback();
        }
    }
    /**
     * Play the video
     * @return {Void}
     */
    play() {
        if (!this.player) {
            return;
        }
        this.player.play();
        this.paused = false;
    }
    /**
     * Pause the video
     * @return {Void}
     */
    pause() {
        if (!this.player) {
            return false;
        }
        this.player.pause();
        this.paused = true;
        return true;
    }
    /**
     * Stop the video
     * @param {Number} starttime
     * @return {Void}
     */
    stop(starttime) {
        this.player.seekTo(starttime * 1000);
        this.player.pause();
    }
    /**
     * Seek the video to a specific time
     * @param {Number} time
     * @return {Promise<Boolean>}
     */
    async seek(time) {
        time = Math.min(time, this.end);
        time = Math.max(time, this.start);
        this.ended = false;
        let currentTime = await this.getCurrentTime();
        this.sendEvent('iv:playerSeekStart', {time: currentTime}, this.node);
        return new Promise((resolve) => {
            this.player.seekTo(time * 1000);
            this.currentTime = time;
            this.sendEvent('iv:playerSeek', {time: time}, this.node);
            resolve(true);
        });
    }
    /**
     * Get the current time of the video
     * @return {Number}
     */
    getCurrentTime() {
        return new Promise((resolve) => {
            this.player.getPosition(function(position) {
                resolve(position / 1000);
            });
        });
    }
    /**
     * Get the duration of the video
     * @return {Number}
     */
    getDuration() {
        const totaltime = Number(this.totaltime);
        return Number.isFinite(totaltime) ? totaltime : 0;
    }
    /**
     * Check if the video is paused
     * @return {Boolean}
     */
    isPaused() {
        if (this.paused) {
            return true;
        }
        return new Promise((resolve) => {
            this.player.isPaused(function(paused) {
                resolve(paused);
            });
        });
    }
    /**
     * Check if the video is playing
     * @return {Boolean}
     */
    isPlaying() {
        if (this.paused) {
            return false;
        }
        return new Promise((resolve) => {
            this.player.isPaused(function(paused) {
                resolve(!paused);
            });
        });
    }
    /**
     * Check if the video is ended
     * @return {Boolean}
     */
    isEnded() {
        return this.ended || this.currentTime >= this.end;
    }
    /**
     * Get the aspect ratio of the video
     * @return {Number}
     */
    ratio() {
        return 16 / 9; // SOUNDCLOUD always return 16:9 as of 2024.
    }
    /**
     * Destroy the player
     * @return {Void}
     */
    destroy() {
        try {
            this.player.pause();
            $(`#${this.node}`).remove();
        } catch (e) {
            // Do nothing
        }
        player[this.node] = null;
        this.sendEvent('iv:playerDestroyed', null, this.node);
    }
    /**
     * Get the state of the player
     * @return {Number}
     */
    getState() {
        return this.isPaused ? 'paused' : 'playing';
    }
    /**
     * Set playback rate of the video
     */
    setRate() {
        return false;
    }
    /**
     * Get the playback rate of the video
     * @return {Number}
     */
    getRate() {
        return 1;
    }
    /**
     * Mute the video
     */
    mute() {
        this.player.setVolume(0);
        this.sendEvent('iv:playerVolumeChange', {volume: 0}, this.node);
    }
    /**
     * Unmute the video
     */
    unMute() {
        this.player.setVolume(100);
        this.sendEvent('iv:playerVolumeChange', {volume: 1}, this.node);
    }

    async isMuted() {
        return new Promise((resolve) => {
            this.player.getVolume(function(volume) {
                resolve(volume === 0);
            });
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
     */
    setCaption() {
        // SoundCloud does not support captions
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

export default SoundCloud;

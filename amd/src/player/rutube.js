/* eslint-disable */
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
 * Rutube Player class
 *
 * @module     mod_interactivevideo/player/rutube
 * @copyright  2024 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {dispatchEvent} from 'core/event_dispatcher';
import $ from 'jquery';
import allowAutoplay from 'mod_interactivevideo/player/checkautoplay';
import {get_string as getString} from 'core/str';
import {fetchThumbnail} from 'mod_interactivevideo/player/poster';

let player = {};

class Rutube {
    /**
     * Constructs a Rutube player instance.
     */
    constructor() {
        this.type = 'rutube';
        this.useAnimationFrame = true;
        this.frequency = 0.25;
        this.support = {
            playbackrate: true,
            quality: true,
            password: false,
        };
    }
    /**
     * Find the poster of a video without building a player.
     *
     * @param {string} url
     * @return {Promise<string>} The poster URL, or '' when there is none.
     */
    async getPoster(url) {
        const match = /rutube\.ru\/video\/(?:private\/)?([^/?#]+)/.exec(url);
        if (!match) {
            return '';
        }
        const key = /[?&]p=([^&#]+)/.exec(url);
        return fetchThumbnail(`https://rutube.ru/api/play/options/${match[1]}${key ? `?p=${key[1]}` : ''}`);
    }

    async getInfo(url, node) {
        this.node = node;
        const _this = this;
        let self = this;
        let regex = /(?:https?:\/\/)?(?:www\.)?(?:rutube\.ru\/video\/(?:private\/)?)(.+)/;
        let match = regex.exec(url);
        let videoId = match[1];
        // Get the value of the private key url parameter.
        let privateKey = '';
        let keys = url.split('/?p=');
        if (keys.length > 1) {
            privateKey = keys[1];
            privateKey = privateKey.split('&')[0];
        }
        videoId = videoId.split("?")[0];
        return new Promise((resolve) => {
            $.ajax({
                url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php',
                type: 'POST',
                data: {
                    action: 'get_from_url',
                    contextid: M.cfg.contextid,
                    url: `https://rutube.ru/api/play/options/${videoId}${privateKey != '' ? `?p=${privateKey}` : ''}`,
                    sesskey: M.cfg.sesskey,
                },
            }).done(function(data) {
                if (data.html === undefined) {
                    _this.sendEvent('iv:playerError', {error: data}, _this.node);
                }
                self.posterImage = data.thumbnail_url;
                self.totaltime = data.duration / 1000;
                self.title = data.title;
                let iframeurl = `https://rutube.ru/play/embed/${videoId}${privateKey != '' ? `?p=${privateKey}` : ''}`;
                $(`#${node}`).replaceWith(`<iframe id="${node}" src="${iframeurl}" frameBorder="0" allow="clipboard-write; autoplay"
                 webkitAllowFullScreen mozallowfullscreen allowFullScreen></iframe>`);

                player[node] = document.getElementById(node);
                self.player = player[node];
                window.addEventListener('message', function(event) {
                    var message = '';
                    try {
                        message = JSON.parse(event.data);
                    } catch (e) {
                        return;
                    }
                    switch (message.type) {
                        case 'player:ready':
                            resolve({
                                duration: self.totaltime,
                                title: self.title,
                                posterImage: self.posterImage,
                            });
                            break;
                        case 'player:currentTime':
                            self.currentTime = message.data.time;
                            break;
                    };
                });
            });
        });
    }
    /**
     * Load a Rutube player instance.
     * Documented at https://rutube.ru/info/embed
     *
     * @param {string} url - The URL of the Rutube video.
     * @param {number} start - The start time of the video in seconds.
     * @param {number} end - The end time of the video in seconds.
     * @param {object} opts - The options for the player.
     */
    async load(url, start, end, opts = {}) {
        this.showControls = opts.showControls || false;
        const node = opts.node || 'player';
        this.node = node;

        this.allowAutoplay = await allowAutoplay(document.getElementById(node));
        if (!this.allowAutoplay) {
            this.sendEvent('iv:autoplayBlocked', null, this.node);
        }
        this.start = start;
        this.aspectratio = 16 / 9;
        // Sample video: https://rutube.ru/video/9235cf652dcb9d29fb02f3f6692d2a47
        // Private video: https://rutube.ru/video/private/9235cf652dcb9d29fb02f3f6692d2a47/?p=sdf234234234
        const regex = /https:\/\/rutube\.ru\/video\/(?:private\/)?(.+)/;
        let match = regex.exec(url);
        let videoId = match[1];
        // Get the value of the private key url parameter.
        let privateKey = '';
        let keys = url.split('/?p=');
        if (keys.length > 1) {
            privateKey = keys[1];
            privateKey = privateKey.split('&')[0];
        }
        videoId = videoId.split("?")[0];
        this.videoId = videoId;
        let self = this;
        $.ajax({
            url: M.cfg.wwwroot + '/mod/interactivevideo/ajax.php',
            type: 'POST',
            data: {
                action: 'get_from_url',
                contextid: M.cfg.contextid,
                url: `https://rutube.ru/api/play/options/${videoId}${privateKey != '' ? `?p=${privateKey}` : ''}`,
                sesskey: M.cfg.sesskey,
            },
        }).done(function(data) {
            if (data.html === undefined) {
                self.sendEvent('iv:playerError', {error: data}, self.node);
            }
            self.posterImage = data.thumbnail_url;
            let totaltime = data.duration / 1000 - self.frequency;
            end = !end ? totaltime : Math.min(end, totaltime);
            end = Number(end.toFixed(2));
            self.end = end;
            self.totaltime = Number(totaltime.toFixed(2));
            self.duration = self.end - self.start;
            self.currentTime = self.start;
            let html = $(data.html);
            self.aspectratio = html.attr('width') / html.attr('height');
            self.title = data.title;
            // Several tracks can share a language (a manual one and an automatic one), so tracks
            // are told apart by Rutube's subtitle id, which player:setCaption also takes.
            self.captions = (data.captions || []).filter((caption) => caption.sub_id).map((caption) => ({
                code: String(caption.sub_id),
                label: caption.langTitle || caption.code || String(caption.sub_id),
            }));
            self.caption = '';
            // The track the activity asked for, kept until the player reports it: the player applies
            // its own remembered track once its captions load, which overrides an earlier choice.
            self.wantedCaption = null;
            self.captionRetries = 0;
            let captionsSent = false;
            let iframeurl = `https://rutube.ru/play/embed/${videoId}${privateKey != '' ? `?p=${privateKey}` : ''}`;
            $(`#${node}`).replaceWith(`<iframe id="player" src="${iframeurl}" frameBorder="0" allow="clipboard-write; autoplay"
                 webkitAllowFullScreen mozallowfullscreen allowFullScreen></iframe>`);

            player[node] = document.getElementById('player');
            self.player = player[node];
            self.currentQuality = 'auto';
            self.rate = 1;
            window.addEventListener('message', function(event) {
                var message = '';
                try {
                    message = JSON.parse(event.data);
                } catch (e) {
                    return;
                }
                switch (message.type) {
                    case 'player:qualityList':
                        self.qualities = message.data.list;
                        break;
                    case 'player:currentQuality':
                        self.currentQuality = message.data.quality.isAutoQuality ? 'auto' : message.data.quality.quality;
                        break;
                    case 'player:changeState':
                        if (message.data.state === 'playing') {
                            let currentTime = self.currentTime;
                            self.sendEvent('iv:playerPlay', null, self.node);
                            if (currentTime < self.start) {
                                self.seek(self.start);
                                self.ended = false;
                                self.paused = false;
                                self.sendEvent('iv:playerPlaying', {time: currentTime, rate: self.rate}, self.node);
                                return;
                            }
                            if (!self.ended && currentTime >= self.end) {
                                self.ended = true;
                                self.paused = true;
                                self.sendEvent('iv:playerEnded', null, self.node);
                                return;
                            }
                            self.paused = false;
                            self.ended = false;
                            self.sendEvent('iv:playerPlaying', {
                                time: currentTime,
                                rate: self.rate,
                            }, self.node);
                        } else if (message.data.state === 'paused' || message.data.state === 'pause') {
                            self.paused = true;
                            self.sendEvent('iv:playerPaused', null, self.node);
                        } else if (message.data.state === 'ended' || message.data.state === 'stopped') {
                            self.ended = true;
                            self.paused = true;
                            self.sendEvent('iv:playerEnded', null, self.node);
                        }
                        break;
                    case 'player:ready':
                        self.sendEvent('iv:playerReady', null, self.node);
                        if (!captionsSent) {
                            captionsSent = true;
                            self.sendEvent('iv:playerLoaded', {tracks: self.captions, reloaded: false}, self.node);
                        }
                        break;
                    case 'player:changeCaption':
                        // Also sent when the viewer picks a track in the player's own menu.
                        self.caption = message.data.enabled ? String(message.data.current) : '';
                        if (self.wantedCaption === null || self.wantedCaption === self.caption) {
                            self.wantedCaption = null;
                        } else if (self.captionRetries++ < 3) {
                            self.sendCaption(self.wantedCaption);
                        }
                        break;
                    case 'player:playbackSpeedChanged':
                        // Also sent when the viewer picks a speed in the player's own menu.
                        self.rate = Number(message.data.speed) || 1;
                        self.sendEvent('iv:playerRateChange', {rate: self.rate}, self.node);
                        break;
                    case 'player:currentTime':
                        self.currentTime = message.data.time;
                        if (self.currentTime < self.start) {
                            self.currentTime = self.start;
                            self.seek(self.start);
                        }
                        if (self.currentTime > self.end + self.frequency) {
                            self.seek(self.end - self.frequency);
                        }
                        if (self.state === 'paused') {
                            self.sendEvent('iv:playerSeek', {time: self.currentTime}, self.node);
                        }
                        break;
                    case 'player:rollState':
                        if (message.data.state === 'play') { // Ad started
                            $(".video-block, #video-block").addClass('d-none');
                            $("#start-screen").addClass('bg-transparent d-none');
                            $('#annotation-canvas').removeClass('d-none w-0');
                        } else if (message.data.state === 'complete') { // Ad complete/error
                            $(".video-block, #video-block").removeClass('d-none');
                            $("#start-screen").removeClass('bg-transparent d-none');
                        }
                        break;
                    case 'player:error':
                        self.sendEvent('iv:playerError', {error: message.data}, self.node);
                        break;
                };
            });
        }).catch(function(error) {
            self.sendEvent('iv:playerError', {error: error}, self.node);
        });
    }
    doCommand(commandJSON) {
        if (!player[this.node]) {
            return null;
        }
        return player[this.node].contentWindow.postMessage(JSON.stringify(commandJSON), '*');
    }
    /**
     * Plays the video using the Rutube player instance.
     *
     */
    play() {
        this.doCommand({type: 'player:play', data: {}});
        if (!this.showControls && !this.controlHidden) {
            this.doCommand({type: 'player:hideControls', data: {}});
            this.controlHidden = true;
        }
        this.paused = false;
    }
    /**
     * Pauses the Rutube player.
     *
     * This method calls the `pause` function on the `player` object to pause the video playback.
     */
    async pause() {
        await this.doCommand({type: 'player:pause', data: {}});
        this.paused = true;
        return true;
    }
    /**
     * Stops the video playback and sets the current time to the specified start time.
     *
     * @param {number} starttime - The time in seconds to which the video should be set before pausing.
     */
    stop(starttime) {
        this.doCommand({type: 'player:stop', data: {}});
    }
    /**
     * Seeks the video to a specified time.
     *
     * @param {number} time - The time in seconds to seek to.
     * @returns {Promise<number>} A promise that resolves to the time in seconds to which the video was seeked.
     */
    seek(time) {
        if (!time || isNaN(time)) {
            return;
        }
        if (time < 0) {
            time = 0;
        }
        let currentTime = this.getCurrentTime();
        this.sendEvent('iv:playerSeekStart', {time: currentTime}, this.node);
        this.ended = false;
        this.doCommand({type: 'player:setCurrentTime', data: {time}});
        this.sendEvent('iv:playerSeek', {time: time}, this.node);
        return time;
    }
    /**
     * Retrieves the current playback time of the video.
     *
     * @returns {Promise<number>} A promise that resolves to the current time in seconds.
     */
    getCurrentTime() {
        if (!player[this.node]) {
            return 0;
        }
        return this.currentTime;
    }
    /**
     * Asynchronously retrieves the duration of the video.
     *
     * @returns {Promise<number>} A promise that resolves to the duration of the video in seconds.
     */
    getDuration() {
        if (!player[this.node]) {
            return 0;
        }
        const totaltime = Number(this.totaltime);
        return Number.isFinite(totaltime) ? totaltime : 0;
    }
    /**
     * Checks if the Rutube player is paused.
     *
     * @returns {Promise<boolean>} A promise that resolves to a boolean indicating whether the player is paused.
     */
    isPaused() {
        if (!player[this.node]) {
            return true;
        }
        return this.paused;
    }
    /**
     * Checks if the Rutube player is currently playing.
     *
     * @returns {Promise<boolean>} A promise that resolves to `true` if the player is playing, otherwise `false`.
     */
    isPlaying() {
        if (!player[this.node]) {
            return false;
        }
        return !this.paused;
    }
    /**
     * Checks if the Rutube player has ended.
     *
     * @function isEnded
     * @returns {Promise<boolean>} A promise that resolves to a boolean indicating whether the player has ended.
     */
    isEnded() {
        if (!player[this.node]) {
            return false;
        }
        return this.ended || this.currentTime >= this.end;
    }
    /**
     * Calculates the aspect ratio of the video.
     * If the video's aspect ratio is greater than 16:9, it returns the actual aspect ratio.
     * Otherwise, it returns the 16:9 aspect ratio.
     *
     * @returns {Promise<number>} The aspect ratio of the video.
     */
    ratio() {
        if (!player[this.node]) {
            return 16 / 9;
        }
        return this.aspectratio;
    }
    /**
     * Destroys the Rutube player instance if it is initialized.
     * If the player is not initialized, logs an error message to the console.
     */
    destroy() {
        $(this.player).remove();
        player[this.node] = null;
        this.sendEvent('iv:playerDestroyed', null, this.node);
    }
    /**
     * Asynchronously retrieves the current state of the video player.
     *
     * @returns {Promise<string>} A promise that resolves to a string indicating the player's state, either 'paused' or 'playing'.
     */
    async getState() {
        if (!player[this.node]) {
            return 'paused';
        }
        const paused = await player[this.node].isPaused();
        return paused ? 'paused' : 'playing';
    }
    /**
     * Sets the playback rate for the Rutube player.
     *
     * @param {number} rate - The desired playback rate.
     *                        This should be a value supported by the Rutube player.
     */
    setRate(rate) {
        if (!player[this.node]) {
            return 1;
        }
        // Not in Rutube's own embed documentation; player 2.92.0-embed and later accept it.
        // The player confirms with player:playbackSpeedChanged, which updates this.rate.
        this.doCommand({type: 'player:setPlaybackSpeed', data: {speed: Number(rate)}});
        this.rate = Number(rate);
        return rate;
    }
    /**
     * Get the playback rate of the video
     * @return {Number}
     */
    getRate() {
        return this.rate || 1;
    }
    /**
     * Mutes the Rutube player by setting the volume to 0.
     */
    mute() {
        this.doCommand({type: 'player:mute', data: {}});
        this.muted = true;
        this.sendEvent('iv:playerVolumeChange', {volume: 0}, this.node);
    }
    /**
     * Unmutes the Rutube player by setting the volume to 1.
     */
    unMute() {
        this.doCommand({type: 'player:unMute', data: {}});
        this.doCommand({type: 'player:setVolume', data: {volume: 1}});
        this.muted = false;
        this.sendEvent('iv:playerVolumeChange', {volume: 1}, this.node);
    }

    isMuted() {
        if (!player[this.node]) {
            return false;
        }
        return this.muted;
    }

    /**
     * Set quality of the video (NOT IMPLEMENTED)
     * @param {String} quality
     */
    async setQuality(quality) {
        return this.doCommand({type: 'player:changeQuality', data: {quality}});
    }
    /**
     * Get the available qualities of the video (NOT IMPLEMENTED)
     */
    async getQualities() {
        if (!player[this.node]) {
            return null;
            }
        return {
            qualities: ['auto', ...this.qualities],
            qualitiesLabel: [await getString('auto', 'mod_interactivevideo'), ...this.qualities],
            currentQuality: this.currentQuality,
        };
    }

    /**
     * Show a caption track, or hide captions.
     *
     * player:setCaption is not in Rutube's own embed documentation.
     *
     * @param {String} track The track's Rutube subtitle id, or '' to hide captions.
     * @return {String} The track shown.
     */
    async setCaption(track) {
        if (!player[this.node]) {
            return '';
        }
        track = track ? String(track) : '';
        this.wantedCaption = track;
        this.captionRetries = 0;
        this.sendCaption(track);
        return track;
    }

    /**
     * Send a caption track to the player.
     *
     * @param {String} track The track's Rutube subtitle id, or '' to hide captions.
     */
    sendCaption(track) {
        if (track) {
            this.doCommand({type: 'player:setCaption', data: {current: Number(track), enabled: true}});
            return;
        }
        // Turning captions off still names a track; any of the video's tracks will do.
        const current = this.caption || (this.captions?.[0]?.code ?? '');
        if (current) {
            this.doCommand({type: 'player:setCaption', data: {current: Number(current), enabled: false}});
        }
    }

    /**
     * Returns the original Rutube player instance.
     *
     * @returns {Object} The Rutube player instance.
     */
    originalPlayer() {
        return player[this.node];
    }

    /**
     * Helper to dispatch events safely.
     * @param {string} name
     * @param {object} details
     * @param {string} elementid
     */
    sendEvent(name, details = null, elementid = null) {
        let el = elementid ? document.getElementById(elementid) : (this.node ? document.getElementById(this.node) : null);
        if (el) {
            dispatchEvent(name, details, el);
        } else {
            dispatchEvent(name, details);
        }
    }

}

export default Rutube;

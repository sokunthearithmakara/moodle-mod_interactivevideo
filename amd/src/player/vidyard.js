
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
 * Vidyard Player class
 * Doc: https://knowledge.vidyard.com/hc/en-us/articles/360019034753-Using-the-Vidyard-Player-API
 * @module     mod_interactivevideo/player/vidyard
 * @copyright  2024 Sokunthearith Makara <sokunthearithmakara@gmail.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {dispatchEvent} from 'core/event_dispatcher';
import $ from 'jquery';
import allowAutoplay from 'mod_interactivevideo/player/checkautoplay';

var player = {};
class Vidyard {
    /**
     * Constructor of the Vidyard player.
     */
    constructor() {
        this.useAnimationFrame = false;
        this.type = 'vidyard';
        this.frequency = 0.25;
        this.support = {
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
        const match = /share\.vidyard\.com\/watch\/([a-zA-Z0-9]+)/i.exec(url);
        return match ? `https://play.vidyard.com/${match[1]}.jpg` : '';
    }

    async getInfo(url, node) {
        this.node = node;

        let self = this;
        // URL: https://share.vidyard.com/watch/6xY4kDZfFJw8nmfHitJzdJ
        let regex = /(?:https?:\/\/)?(?:share\.vidyard\.com)\/watch\/([a-zA-Z0-9]+)/i;
        var match = regex.exec(url);
        var videoId = match ? match[1] : null;
        this.videoId = videoId;

        // Load the Dyntube API script.
        var tag = document.createElement('script');
        tag.src = "https://play.vidyard.com/embed/v4.js";
        tag.async = true;
        tag.as = "script";
        tag.rel = "preload";
        var firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

        $(`#${node}`).attr({
            'data-uuid': videoId,
            'data-v': '4',
            'data-type': 'inline',
            'data-autoplay': '0',
            'data-viral_sharing': '0',
            'data-embed_button': '0',
            'data-hide_playlist': '1',
            'data-name_overlay': '0',
        }).addClass('vidyard-player-embed');

        return new Promise((resolve) => {
            window.onVidyardAPI = (vidyardEmbed) => {
                vidyardEmbed.api.addReadyListener((_, pl) => {
                    player[node] = pl;
                    // Put your code here.
                    $(pl.container).attr('id', node); // Container id got removed by vidyard. We need to set it again.
                    $(pl.container).parent().removeClass('audio'); // For some reason, vidyard adds audio class to the container.
                    let targetvideo = pl.metadata.chapters_attributes[0].video_attributes;
                    self.targetvideo = targetvideo;
                    self.title = targetvideo.name;
                    self.posterImage = targetvideo.thumbnail_urls.normal;
                    resolve({
                        duration: targetvideo.length_in_seconds,
                        title: self.title,
                        posterImage: self.posterImage,
                    });
                });
            };
        });
    }

    /**
     * Creates an instance of the Vidyard player.
     *
     * @constructor
     * @param {string} url - The URL of the Vidyard video.
     * @param {number} start - The start time of the video in seconds.
     * @param {number} end - The end time of the video in seconds.
     * @param {object} opts - The options for the player.
     * @param {boolean} reloaded
     */
    async load(url, start, end, opts = {}, reloaded = false) {
        let showControls = opts.showControls || false;
        const node = opts.node || 'player';
        this.node = node;
        const _this = this;
        this.allowAutoplay = await allowAutoplay(document.getElementById(node));
        if (!this.allowAutoplay) {
            _this.sendEvent('iv:autoplayBlocked', {
                requireVideoBlock: true,
            }, _this.node);
        }

        let self = this;
        let ready = false;

        // URL: https://share.vidyard.com/watch/6xY4kDZfFJw8nmfHitJzdJ
        let regex = /(?:https?:\/\/)?(?:share\.vidyard\.com)\/watch\/([a-zA-Z0-9]+)/i;
        var match = regex.exec(url);
        var videoId = match ? match[1] : null;
        this.videoId = videoId;

        // Load the Dyntube API script.
        var tag = document.createElement('script');
        tag.src = "https://play.vidyard.com/embed/v4.js";
        tag.async = true;
        tag.as = "script";
        tag.rel = "preload";
        var firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

        $(`#${node}`).attr({
            'data-uuid': videoId,
            'data-v': '4',
            'data-type': 'inline',
            'data-autoplay': '0',
            'data-second': start || 0,
            'data-hidden_controls': showControls ? '0' : '1',
            'data-viral_sharing': '0',
            'data-embed_button': '0',
            'data-hide_playlist': '1',
            'data-name_overlay': '0',
        }).addClass('vidyard-player-embed');

        window.onVidyardAPI = (vidyardEmbed) => {
            vidyardEmbed.api.addReadyListener((_, pl) => {
                player[node] = pl;
                // Put your code here.
                $(pl.container).attr('id', node); // Container id got removed by vidyard. We need to set it again.
                $(pl.container).parent().removeClass('audio'); // For some reason, vidyard adds audio class to the container.
                let targetvideo = pl.metadata.chapters_attributes[0].video_attributes; // Make sure we're playing the first video.
                self.targetvideo = targetvideo;
                self.title = targetvideo.name;
                self.start = start || 0;
                let totaltime = Number(targetvideo.length_in_seconds.toFixed(2)) - self.frequency;
                end = !end ? totaltime : Math.min(end, totaltime);
                end = Number(end.toFixed(2));
                self.end = end;
                self.totaltime = Number(totaltime.toFixed(2));
                self.duration = self.end - self.start;
                self.posterImage = targetvideo.thumbnail_urls.normal;

                player[node].disableCaption();
                let tracks = [];
                // The player picks a track only when given both its name and its language.
                self.captionTracks = {};
                if (targetvideo.captions.length > 0) {
                    targetvideo.captions.forEach((track) => {
                        // Two tracks can share a language; the second one gets a suffix.
                        let code = track.language;
                        for (let i = 2; self.captionTracks[code]; i++) {
                            code = `${track.language}-${i}`;
                        }
                        self.captionTracks[code] = track;
                        tracks.push({
                            label: track.name,
                            code: code,
                        });
                    });
                    self.sendEvent('iv:playerLoaded', {'tracks': tracks, 'reloaded': reloaded}, self.node);
                }
                player[node].on('ready', function() {
                    let $div = $(pl.container).find('.vidyard-div-' + videoId + '[role="region"]');
                    self.aspectratio = $div[0].style['padding-bottom'].replace('%', '') / 100;
                    self.aspectratio = 1 / self.aspectratio;

                    ready = true;
                    self.sendEvent('iv:playerReady', null, self.node);

                    setTimeout(() => {
                        $('.video-block, #video-block').addClass('no-pointer bg-transparent');
                    }, 1000);
                });

                player[node].on('play', function() {
                    self.paused = false;
                    self.sendEvent('iv:playerPlay', null, self.node);
                });

                player[node].on('pause', function() {
                    self.paused = true;
                    self.sendEvent('iv:playerPaused', null, self.node);
                });

                player[node].on('videoComplete', async function() {
                    self.ended = true;
                    if (pl.metadata.chapters_attributes.length > 1) {
                        player[node].playVideoAtIndex(0);
                        player[node].pause();
                    }
                    player[node].seek(self.start);
                    self.sendEvent('iv:playerEnded', null, self.node);
                });

                player[node].on('timeupdate', function(e) {
                    if (!ready) {
                        return;
                    }
                    if (e > self.end) {
                        self.ended = true;
                        self.paused = true;
                        player[node].seek(self.start);
                        player[node].pause();
                        self.sendEvent('iv:playerEnded', null, self.node);
                        return;
                    }
                    if (e < self.start) {
                        player[node].seek(self.start);
                    }
                    self.paused = false;
                    self.ended = false;
                    self.sendEvent('iv:playerPlaying', {time: e, rate: player[node].rate || 1}, self.node);
                });

                player[node].on('volumechange', function(e) {
                    self.sendEvent('iv:playerVolumeChange', {volume: e.volume}, self.node);
                });
            }, videoId);
        };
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
        player[this.node].seek(starttime);
        player[this.node].pause();
    }
    /**
     * Seek the video to a specific time
     * @param {Number} time
     * @return {Promise<Boolean>}
     */
    async seek(time) {
        if (!player[this.node]) {
            return time;
        }
        let currentTime = player[this.node].currentTime();
        this.sendEvent('iv:playerSeekStart', {time: currentTime}, this.node);
        this.ended = false;
        return new Promise((resolve) => {
            player[this.node].seek(time, true);
            this.sendEvent('iv:playerSeek', {time: time}, this.node);
            resolve(true);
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
        return player[this.node].currentTime();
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
        return this.targetvideo.length_in_seconds;
    }
    /**
     * Check if the video is paused
     * @return {Boolean}
     */
    isPaused() {
        if (!player[this.node]) {
            return true;
        }
        return this.paused;
    }
    /**
     * Check if the video is playing
     * @return {Boolean}
     */
    isPlaying() {
        if (!player[this.node]) {
            return false;
        }
        return !this.paused;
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

        return this.paused ? 'paused' : 'playing';
    }
    /**
     * Set playback rate of the video
     * @param {Number} rate
     */
    setRate(rate) {
        if (!player[this.node]) {
            return rate;
        }
        player[this.node].setPlaybackSpeed(rate);
        this.sendEvent('iv:playerRateChange', {rate: rate}, this.node);
        player[this.node].rate = rate;
        return rate;
    }
    /**
     * Get the playback rate of the video
     * @return {Number}
     */
    getRate() {
        if (!player[this.node]) {
            return 1;
        }
        return player[this.node].rate || 1;
    }
    /**
     * Mute the video
     */
    mute() {
        if (!player[this.node]) {
            return;
        }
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
        player[this.node].setVolume(1);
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
     * Get the original player object
     */
    originalPlayer() {
        return player[this.node];
    }

    /**
     * Set subtitle
     * @param {string} track The track code from iv:playerLoaded, or '' to hide captions.
     */
    setCaption(track) {
        if (!player[this.node]) {
            return;
        }
        if (!track || track === '') {
            player[this.node].disableCaption();
            return;
        }
        const caption = this.captionTracks?.[track];
        if (caption) {
            player[this.node].enableCaption(caption.name, caption.language);
        } else {
            player[this.node].enableCaption();
        }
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

export default Vidyard;

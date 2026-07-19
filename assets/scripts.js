   // ================================================================
        //  SOUND ENGINE
        // ================================================================

        const SoundEngine = {
            ctx: null,
            init() {
                if (!this.ctx) this.ctx = new(window.AudioContext || window.webkitAudioContext)();
            },
            play(type) {
                if (!this.ctx) this.init();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                const now = this.ctx.currentTime;
                switch (type) {
                    case 'click':
                        osc.frequency.setValueAtTime(700, now);
                        osc.frequency.exponentialRampToValueAtTime(500, now + 0.06);
                        gain.gain.setValueAtTime(0.12, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                        osc.start(now);
                        osc.stop(now + 0.08);
                        break;
                    case 'success':
                        osc.frequency.setValueAtTime(523, now);
                        osc.frequency.setValueAtTime(659, now + 0.08);
                        osc.frequency.setValueAtTime(784, now + 0.16);
                        gain.gain.setValueAtTime(0.1, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
                        osc.start(now);
                        osc.stop(now + 0.3);
                        break;
                    case 'heartbeat':
                        osc.frequency.setValueAtTime(35, now);
                        gain.gain.setValueAtTime(0.18, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                        osc.start(now);
                        osc.stop(now + 0.1);
                        setTimeout(() => {
                            const o2 = this.ctx.createOscillator();
                            const g2 = this.ctx.createGain();
                            o2.connect(g2);
                            g2.connect(this.ctx.destination);
                            o2.frequency.setValueAtTime(35, this.ctx.currentTime);
                            g2.gain.setValueAtTime(0.12, this.ctx.currentTime);
                            g2.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
                            o2.start(this.ctx.currentTime);
                            o2.stop(this.ctx.currentTime + 0.08);
                        }, 180);
                        break;
                    case 'gold':
                        [523, 659, 784, 1047, 784, 659].forEach((f, i) => {
                            setTimeout(() => {
                                const o = this.ctx.createOscillator();
                                const g = this.ctx.createGain();
                                o.connect(g);
                                g.connect(this.ctx.destination);
                                o.frequency.setValueAtTime(f, this.ctx.currentTime);
                                g.gain.setValueAtTime(0.06, this.ctx.currentTime);
                                g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
                                o.start(this.ctx.currentTime);
                                o.stop(this.ctx.currentTime + 0.15);
                            }, i * 100);
                        });
                        break;
                    case 'ending':
                        [523, 659, 784, 1047].forEach((f, i) => {
                            setTimeout(() => {
                                const o = this.ctx.createOscillator();
                                const g = this.ctx.createGain();
                                o.connect(g);
                                g.connect(this.ctx.destination);
                                o.frequency.setValueAtTime(f, this.ctx.currentTime);
                                g.gain.setValueAtTime(0.07, this.ctx.currentTime);
                                g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
                                o.start(this.ctx.currentTime);
                                o.stop(this.ctx.currentTime + 0.4);
                            }, i * 150);
                        });
                        break;
                }
            }
        };

        // ================================================================
        //  MUSIC ENGINE - Background Music
        // ================================================================

        const MusicEngine = {
            ctx: null,
            isPlaying: false,
            isMuted: false,
            volume: 0.3,
            currentOscillators: [],
            currentGains: [],
            intervalId: null,
            currentPattern: 'gentle',

            init() {
                if (!this.ctx) {
                    this.ctx = new(window.AudioContext || window.webkitAudioContext)();
                }
            },

            start() {
                this.init();
                if (this.isPlaying) return;
                this.isPlaying = true;
                this.playPattern('gentle');
            },

            stop() {
                this.isPlaying = false;
                this.stopAllNotes();
                if (this.intervalId) {
                    clearInterval(this.intervalId);
                    this.intervalId = null;
                }
            },

            toggleMute() {
                this.isMuted = !this.isMuted;
                if (this.isMuted) {
                    this.stopAllNotes();
                    if (this.intervalId) {
                        clearInterval(this.intervalId);
                        this.intervalId = null;
                    }
                } else {
                    if (this.isPlaying) {
                        this.playPattern(this.currentPattern);
                    }
                }
                return this.isMuted;
            },

            setVolume(val) {
                this.volume = Math.max(0, Math.min(1, val));
                this.currentGains.forEach(g => {
                    if (g) g.gain.setTargetAtTime(this.volume * 0.08, this.ctx.currentTime, 0.1);
                });
            },

            stopAllNotes() {
                this.currentOscillators.forEach(o => {
                    if (o) {
                        try { o.stop(); } catch (e) {}
                    }
                });
                this.currentOscillators = [];
                this.currentGains = [];
            },

            playNote(frequency, duration, delay = 0, volumeMul = 1) {
                if (!this.ctx || this.isMuted) return null;
                try {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(frequency, this.ctx.currentTime + delay);
                    const vol = this.volume * 0.08 * volumeMul;
                    gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
                    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
                    osc.start(this.ctx.currentTime + delay);
                    osc.stop(this.ctx.currentTime + delay + duration);
                    this.currentOscillators.push(osc);
                    this.currentGains.push(gain);
                    return { osc, gain };
                } catch (e) { return null; }
            },

            playPattern(pattern) {
                if (this.intervalId) {
                    clearInterval(this.intervalId);
                    this.intervalId = null;
                }

                this.currentPattern = pattern;
                let notes = [];
                let tempo = 2000;

                switch (pattern) {
                    case 'gentle':
                        notes = [
                            [523, 0.4, 0, 1],
                            [659, 0.3, 0.3, 0.7],
                            [587, 0.4, 0.6, 0.8],
                            [523, 0.3, 0.9, 0.6],
                            [784, 0.4, 1.2, 0.9],
                            [659, 0.3, 1.5, 0.7],
                            [523, 0.5, 1.8, 0.8],
                            [587, 0.3, 2.2, 0.6],
                        ];
                        tempo = 2400;
                        break;
                    case 'hopeful':
                        notes = [
                            [523, 0.3, 0, 1],
                            [659, 0.3, 0.2, 0.8],
                            [784, 0.3, 0.4, 0.9],
                            [1047, 0.3, 0.6, 0.7],
                            [880, 0.3, 0.9, 0.8],
                            [784, 0.3, 1.1, 0.7],
                            [659, 0.4, 1.4, 0.9],
                            [523, 0.4, 1.8, 0.8],
                        ];
                        tempo = 2000;
                        break;
                    case 'melancholy':
                        notes = [
                            [392, 0.5, 0, 1],
                            [523, 0.4, 0.4, 0.7],
                            [440, 0.5, 0.8, 0.8],
                            [392, 0.4, 1.2, 0.6],
                            [587, 0.5, 1.6, 0.9],
                            [523, 0.4, 2.0, 0.7],
                            [440, 0.6, 2.4, 0.8],
                        ];
                        tempo = 2800;
                        break;
                    case 'triumphant':
                        notes = [
                            [523, 0.2, 0, 1],
                            [659, 0.2, 0.15, 0.9],
                            [784, 0.2, 0.3, 1],
                            [1047, 0.3, 0.5, 0.8],
                            [784, 0.2, 0.8, 0.9],
                            [880, 0.2, 0.95, 0.8],
                            [1047, 0.3, 1.1, 1],
                            [1175, 0.3, 1.4, 0.9],
                            [1047, 0.4, 1.8, 0.8],
                        ];
                        tempo = 1800;
                        break;
                    case 'dark':
                        notes = [
                            [220, 0.6, 0, 1],
                            [277, 0.4, 0.5, 0.7],
                            [247, 0.6, 1.0, 0.8],
                            [220, 0.4, 1.5, 0.6],
                            [330, 0.6, 2.0, 0.9],
                            [277, 0.4, 2.5, 0.7],
                            [247, 0.8, 3.0, 0.8],
                        ];
                        tempo = 3000;
                        break;
                    default:
                        notes = [
                            [523, 0.4, 0, 1],
                            [659, 0.3, 0.3, 0.7],
                            [587, 0.4, 0.6, 0.8],
                        ];
                        tempo = 2400;
                }

                let noteIndex = 0;
                const playNextNote = () => {
                    if (!this.isPlaying || this.isMuted) {
                        this.intervalId = setTimeout(playNextNote, 500);
                        return;
                    }
                    if (noteIndex >= notes.length) {
                        noteIndex = 0;
                    }
                    const note = notes[noteIndex];
                    this.playNote(note[0], note[1], 0, note[3] || 1);
                    noteIndex++;
                    this.intervalId = setTimeout(playNextNote, tempo / notes.length);
                };

                playNextNote();
            },

            setPattern(pattern) {
                if (this.currentPattern === pattern) return;
                this.currentPattern = pattern;
                if (this.isPlaying && !this.isMuted) {
                    this.stopAllNotes();
                    if (this.intervalId) {
                        clearInterval(this.intervalId);
                        this.intervalId = null;
                    }
                    setTimeout(() => {
                        if (this.isPlaying && !this.isMuted) {
                            this.playPattern(pattern);
                        }
                    }, 300);
                }
            }
        };

        // ================================================================
        //  GAME DATA — 15 Chapters with Images
        // ================================================================

        const chapters = [{
            id: 1,
            year: "Grade 1",
            title: "First Glance",
            sceneClass: "scene-classroom",
            image: "assets/images/chapter1.jpg",
            narrative: `It was 2012. You were five years old. You walked into your first-grade classroom, clutching your backpack. And then you saw her. She was sitting by the window, drawing a rainbow. <span class="highlight">This was the beginning of everything.</span>`,
            objects: [
                { id: 'girl', icon: '👧', label: 'The Girl', hint: 'Click to approach her', clickable: true },
                { id: 'rainbow', icon: '🌈', label: 'Her Drawing', hint: 'Click to see it', clickable: true },
                { id: 'desk', icon: '🪑', label: 'Empty Desk', hint: 'Click to sit down', clickable: true }
            ],
            interactions: {
                'girl': { responses: ['She looks up and smiles at you.', 'Her eyes sparkle. You feel your heart race.'],
                    required: 2 },
                'rainbow': { responses: ['It\'s a beautiful rainbow with seven colors.', 'She drew a tiny sun next to it.'],
                    required: 1 },
                'desk': { responses: ['You sit down. The desk is small.', 'You can see her from here.'], required: 1 }
            },
            choices: [{
                id: 'g1',
                label: 'Genuine',
                icon: '💚',
                text: 'Walk up to her. "That\'s a pretty drawing. Can I sit with you?"',
                type: 'genuine',
                outcome: 'She smiles. You become friends. Your heart soars.',
                story: 'You walked up to her and said hello. She smiled. You were friends from that day on.',
                whatHappened: 'You actually walked up to her and said hello. She smiled and you became friends. This was the start of everything.',
                couldHave: 'You could have been too scared and just watched from afar. But you weren\'t. You took the first step.'
            }, {
                id: 'c1',
                label: 'Control',
                icon: '🖤',
                text: 'Stare at her from across the room. Never say a word.',
                type: 'control',
                outcome: 'She notices you watching. She feels uncomfortable.',
                story: 'You watched her from afar. You never said a word.',
                whatHappened: 'You didn\'t do this. You actually walked up to her. But this path shows what could have happened if fear won.',
                couldHave: 'If you had let fear control you, you would have stayed silent. You would have missed everything.'
            }]
        }, {
            id: 2,
            year: "Grade 2",
            title: "The Brotherhood",
            sceneClass: "scene-schoolyard",
            image: "assets/images/chapter2.jpg",
            narrative: `2nd grade. You discovered the power of belonging. You and your friends created a brotherhood—a clan. But there was another clan: <span class="highlight">Robine</span>. They were your rivals.`,
            objects: [
                { id: 'flag', icon: '🏴', label: 'Your Clan Flag', hint: 'Click to rally your clan', clickable: true },
                { id: 'rival', icon: '⚔️', label: 'Robine Clan', hint: 'Click to confront them', clickable: true },
                { id: 'shield', icon: '🛡️', label: 'A Shield', hint: 'Click to pick it up', clickable: true }
            ],
            interactions: {
                'flag': { responses: ['Your clan gathers around you.', 'You feel powerful leading them.'], required: 1 },
                'rival': { responses: ['They stare back. Tension rises.', 'Their leader steps forward.'], required: 2 },
                'shield': { responses: ['You pick up the shield. It feels heavy.', 'You\'re ready for anything.'],
                    required: 1 }
            },
            choices: [{
                id: 'g2',
                label: 'Genuine',
                icon: '💚',
                text: '"Let\'s just be friends. We don\'t have to fight."',
                type: 'genuine',
                outcome: 'The rivalry ends. You make new friends.',
                story: 'You chose peace. The war ended.',
                whatHappened: 'You actually tried to make peace, but the rivalry was strong. Some fights happened, but you learned to let go.',
                couldHave: 'You could have escalated the conflict. Instead, you learned that peace is better than war.'
            }, {
                id: 'c2',
                label: 'Control',
                icon: '🖤',
                text: '"Bring it on. We\'ll destroy you."',
                type: 'control',
                outcome: 'You win the fight. Your clan fears you.',
                story: 'You chose war. You won. Your clan feared you.',
                whatHappened: 'You didn\'t go this far. But you did feel the thrill of competition. You learned that winning isn\'t everything.',
                couldHave: 'If you had let pride control you, you would have made enemies. Instead, you learned to fight with honor.'
            }]
        }, {
            id: 3,
            year: "Grade 3",
            title: "The Prodigy",
            sceneClass: "scene-stage",
            image: "assets/images/chapter3.jpg",
            narrative: `3rd grade. You discovered you had a gift. You played piano for your teacher, and the whole school noticed. You also recited the multiples of 7—<span class="highlight">fast, flawless, perfect</span>.`,
            objects: [
                { id: 'piano', icon: '🎹', label: 'The Piano', hint: 'Click to play a note', clickable: true },
                { id: 'crowd', icon: '👥', label: 'The Audience', hint: 'Click to hear them cheer', clickable: true },
                { id: 'numbers', icon: '7️⃣', label: 'Multiples of 7', hint: 'Click to recite', clickable: true }
            ],
            interactions: {
                'piano': { responses: ['You play a beautiful chord.', 'The notes echo through the hall.'], required: 2 },
                'crowd': { responses: ['They applaud loudly.', 'You hear someone whistle.'], required: 1 },
                'numbers': { responses: ['7, 14, 21, 28, 35... you recite flawlessly.', 'The teacher is amazed.'],
                    required: 1 }
            },
            choices: [{
                id: 'g3',
                label: 'Genuine',
                icon: '💚',
                text: '"Practice. You can do it too if you try!"',
                type: 'genuine',
                outcome: 'You inspire him. He becomes your friend.',
                story: 'You shared your secret. You inspired someone.',
                whatHappened: 'You actually shared your techniques with others. You taught them the multiples of 7. You became known as the "smart kid."',
                couldHave: 'You could have kept your talents to yourself and let others struggle. But you chose to share.'
            }, {
                id: 'c3',
                label: 'Control',
                icon: '🖤',
                text: '"You couldn\'t do this. I\'m just better."',
                type: 'control',
                outcome: 'He walks away hurt. You feel proud.',
                story: 'You put him down. You felt superior.',
                whatHappened: 'You didn\'t say this. But you did feel proud of your achievements. You learned that talent is a gift, not a weapon.',
                couldHave: 'If you had let arrogance take over, you would have lost a potential friend. Instead, you stayed humble.'
            }]
        }, {
            id: 4,
            year: "Grade 4",
            title: "The Warrior",
            sceneClass: "scene-taekwondo",
            image: "assets/images/chapter4.jpg",
            narrative: `4th grade. You discovered something new—<span class="gold">Taekwondo</span>. You started training, not just for yourself, but for her. You wanted to be strong. You wanted to be someone she could be proud of. Then came the tournament. You faced your opponent, a boy known for his skill. You fought with everything you had. <span class="gold">You knocked him out. You won the gold medal.</span> In that moment, you felt like a warrior. You did it for her.`,
            objects: [
                { id: 'medal', icon: '🥇', label: 'Gold Medal', hint: 'Click to claim your victory', clickable: true },
                { id: 'opponent', icon: '🥋', label: 'Your Opponent', hint: 'Click to face him', clickable: true },
                { id: 'her3', icon: '💕', label: 'She Watches', hint: 'Click to see her reaction', clickable: true }
            ],
            interactions: {
                'medal': { responses: ['You hold the gold medal. It shines like the sun.', 'You did it. You won.'],
                    required: 2 },
                'opponent': { responses: ['He attacks. You block. You strike back.', 'He falls. The crowd goes silent. You win.'],
                    required: 2 },
                'her3': { responses: ['She smiles at you. She saw everything.', 'Your heart swells. This was for her.'],
                    required: 1 }
            },
            choices: [{
                id: 'g4',
                label: 'Genuine',
                icon: '💚',
                text: '"This win is for everyone who believed in me. Especially you."',
                type: 'genuine',
                outcome: 'She smiles. She\'s proud of you. You feel like a champion.',
                story: 'You dedicated your victory to her and everyone who supported you. You were humble in triumph.',
                whatHappened: 'You did win the gold medal. You trained hard, and she was there watching. You felt like a champion. You didn\'t just win for yourself—you won for everyone who believed in you.',
                couldHave: 'You could have let the victory go to your head. You could have been arrogant. But you stayed humble and gracious.'
            }, {
                id: 'c4',
                label: 'Control',
                icon: '🖤',
                text: '"I\'m the best. No one can beat me. This is mine."',
                type: 'control',
                outcome: 'You boast about your victory. People are impressed but intimidated.',
                story: 'You let the gold medal fuel your ego. You felt invincible.',
                whatHappened: 'You didn\'t boast. You stayed humble. But you did feel proud—and that pride pushed you to keep training.',
                couldHave: 'If you had let pride consume you, you would have lost the respect of others. Instead, you won with grace.'
            }]
        }, {
            id: 5,
            year: "Grade 5",
            title: "The Connection",
            sceneClass: "scene-hallway",
            image: "assets/images/chapter5.jpg",
            narrative: `5th grade. After four years of watching from afar, you finally got close to her. You talked every day. She laughed at your jokes. <span class="highlight">This was it.</span>`,
            objects: [
                { id: 'her4', icon: '💕', label: 'Her', hint: 'Click to talk to her', clickable: true },
                { id: 'locker', icon: '🔒', label: 'Her Locker', hint: 'Click to leave a note', clickable: true },
                { id: 'friends2', icon: '👫', label: 'Your Friends', hint: 'Click to hang out', clickable: true }
            ],
            interactions: {
                'her4': { responses: ['She smiles at you. "Hey you!"', 'Your heart skips a beat.'], required: 2 },
                'locker': { responses: ['You slip a note into her locker.', 'You hope she finds it.'], required: 1 },
                'friends2': { responses: ['They wave you over.', 'You feel accepted.'], required: 1 }
            },
            choices: [{
                id: 'g5',
                label: 'Genuine',
                icon: '💚',
                text: '"Yes... you. I\'ve liked you since 1st grade."',
                type: 'genuine',
                outcome: 'She blushes. You\'re terrified but free.',
                story: 'You confessed your feelings. She blushed.',
                whatHappened: 'You got closer to her. She laughed at your jokes. You felt like you were in paradise.',
                couldHave: 'You could have been too scared to confess. But you weren\'t. You took the risk.'
            }, {
                id: 'c5',
                label: 'Control',
                icon: '🖤',
                text: '"Do YOU like anyone?"',
                type: 'control',
                outcome: 'You deflect. You need to know her feelings first.',
                story: 'You deflected. You needed to know her feelings.',
                whatHappened: 'You didn\'t deflect. You were honest. But there were moments when you held back, unsure.',
                couldHave: 'If you had always deflected, you would have missed the chance to be vulnerable. But you weren\'t. You were brave.'
            }]
        }, {
            id: 6,
            year: "Grade 6",
            title: "The Heartbreak",
            sceneClass: "scene-gym",
            image: "assets/images/chapter6.jpg",
            narrative: `6th grade. Something changed. She became distant. Then at the year-end party, you saw her—<span class="highlight">she was dancing with someone else</span>. Your heart shattered.`,
            objects: [
                { id: 'dance2', icon: '💃', label: 'The Dance Floor', hint: 'Click to watch', clickable: true },
                { id: 'heart2', icon: '💔', label: 'Your Heart', hint: 'Click to feel the pain', clickable: true },
                { id: 'exit2', icon: '🚪', label: 'The Exit', hint: 'Click to leave', clickable: true }
            ],
            interactions: {
                'dance2': { responses: ['She\'s laughing with him.', 'You feel a knife in your chest.'], required: 2 },
                'heart2': { responses: ['It aches. You can barely breathe.', 'You remember 1st grade.'], required: 1 },
                'exit2': { responses: ['You walk out. The cold air hits you.', 'You don\'t look back.'], required: 1 }
            },
            choices: [{
                id: 'g6',
                label: 'Genuine',
                icon: '💚',
                text: 'Walk away quietly. Cry alone.',
                type: 'genuine',
                outcome: 'You let her be happy. It hurts, but you survive.',
                story: 'You walked away. You cried alone.',
                whatHappened: 'You were heartbroken. You didn\'t understand why she grew distant. It took years to heal.',
                couldHave: 'You could have made a scene. You could have lashed out. But you walked away with dignity.'
            }, {
                id: 'c6',
                label: 'Control',
                icon: '🖤',
                text: 'Interrupt them. Make a scene.',
                type: 'control',
                outcome: 'You ruin her night. She looks at you with pity.',
                story: 'You made a scene. You ruined her night.',
                whatHappened: 'You didn\'t make a scene. But you wanted to. You wanted to scream. But you held back.',
                couldHave: 'If you had let anger control you, you would have embarrassed yourself. Instead, you chose silence.'
            }]
        }, {
            id: 7,
            year: "Grade 7",
            title: "The New Beginning",
            sceneClass: "scene-newchool",
            image: "assets/images/chapter7.jpg",
            narrative: `You changed schools. New environment. New people. You became a star—<span class="highlight">academic achievements, honors, recognition</span>. You were rebuilding yourself.`,
            objects: [
                { id: 'trophy3', icon: '🏆', label: 'An Award', hint: 'Click to accept it', clickable: true },
                { id: 'books2', icon: '📚', label: 'Your Books', hint: 'Click to study', clickable: true },
                { id: 'friend2', icon: '🤝', label: 'A New Friend', hint: 'Click to say hi', clickable: true }
            ],
            interactions: {
                'trophy3': { responses: ['You hold it. It feels earned.', 'Your hard work paid off.'], required: 1 },
                'books2': { responses: ['You open the book. Knowledge awaits.', 'You study hard.'], required: 1 },
                'friend2': { responses: ['They smile. "Hey, new kid!"', 'You feel welcome.'], required: 2 }
            },
            choices: [{
                id: 'g7',
                label: 'Genuine',
                icon: '💚',
                text: '"I needed a fresh start. But I\'m happy here now."',
                type: 'genuine',
                outcome: 'You\'re honest. You make a real friend.',
                story: 'You were honest. You made a real friend.',
                whatHappened: 'You changed schools. You found new friends. You discovered you could be happy again.',
                couldHave: 'You could have stayed bitter and isolated. Instead, you opened up to new possibilities.'
            }, {
                id: 'c7',
                label: 'Control',
                icon: '🖤',
                text: '"I don\'t want to talk about it."',
                type: 'control',
                outcome: 'Your friend feels shut out.',
                story: 'You shut them out. You isolated yourself.',
                whatHappened: 'You didn\'t shut everyone out. But there were times you kept to yourself. You learned that healing takes time.',
                couldHave: 'If you had always pushed people away, you would have been alone. Instead, you let some people in.'
            }]
        }, {
            id: 8,
            year: "Grade 8",
            title: "The Pandemic",
            sceneClass: "scene-digital",
            image: "assets/images/chapter8.jpg",
            narrative: `2020. The pandemic hit. Everything went online. And there she was—her face on your screen after two years. <span class="highlight">Time froze.</span>`,
            objects: [
                { id: 'screen2', icon: '💻', label: 'Your Screen', hint: 'Click to see her', clickable: true },
                { id: 'message2', icon: '💬', label: 'Chat Box', hint: 'Click to type a message', clickable: true },
                { id: 'z2', icon: '🎮', label: 'Z\'s Game', hint: 'Click to join', clickable: true }
            ],
            interactions: {
                'screen2': { responses: ['She\'s there. You can\'t breathe.', 'Two years. She looks the same.'], required: 2 },
                'message2': { responses: ['You type: "Hey." Delete it. Type again.', 'You hit send.'], required: 1 },
                'z2': { responses: ['Z invites you. She\'ll be there.', 'You accept.'], required: 1 }
            },
            choices: [{
                id: 'g8',
                label: 'Genuine',
                icon: '💚',
                text: 'Just watch her from afar. Feel the moment.',
                type: 'genuine',
                outcome: 'You feel the weight of two years.',
                story: 'You watched from afar. You felt the weight.',
                whatHappened: 'You saw her again. You tried to talk. It didn\'t go as planned. But you tried.',
                couldHave: 'You could have stayed silent and never reached out. But you tried. That took courage.'
            }, {
                id: 'c8',
                label: 'Control',
                icon: '🖤',
                text: 'Walk up to her immediately. Force the encounter.',
                type: 'control',
                outcome: 'She\'s startled. You look desperate.',
                story: 'You forced the encounter. She was startled.',
                whatHappened: 'You didn\'t force it. You were more careful. But you wanted to. You wanted to rush back to her.',
                couldHave: 'If you had been too aggressive, you would have pushed her away. Instead, you gave her space.'
            }]
        }, {
            id: 9,
            year: "Age 14",
            title: "Paradise",
            sceneClass: "scene-park",
            image: "assets/images/chapter9.jpg",
            narrative: `Months passed. After six years of chasing, you were finally there. <span class="highlight">It was paradise.</span>`,
            objects: [
                { id: 'cherry2', icon: '🌸', label: 'Cherry Blossoms', hint: 'Click to watch them fall', clickable: true },
                { id: 'her5', icon: '💖', label: 'Her', hint: 'Click to hold her hand', clickable: true },
                { id: 'bench2', icon: '🪑', label: 'A Bench', hint: 'Click to sit together', clickable: true }
            ],
            interactions: {
                'cherry2': { responses: ['The petals fall like snow.', 'It\'s beautiful.'], required: 1 },
                'her5': { responses: ['She takes your hand.', 'You feel complete.'], required: 2 },
                'bench2': { responses: ['You sit side by side.', 'The world fades away.'], required: 1 }
            },
            choices: [{
                id: 'g9',
                label: 'Genuine',
                icon: '💚',
                text: '"I\'ve waited a long time for this."',
                type: 'genuine',
                outcome: 'You\'re vulnerable. She opens up.',
                story: 'You were vulnerable. She opened up.',
                whatHappened: 'You were close again. It felt like paradise. You thought this was finally it.',
                couldHave: 'You could have played it cool and never shown your feelings. But you were honest. That was brave.'
            }, {
                id: 'c9',
                label: 'Control',
                icon: '🖤',
                text: '"You have no idea what I\'ve sacrificed."',
                type: 'control',
                outcome: 'She feels guilty. You have power.',
                story: 'You guilt-tripped her. She felt guilty.',
                whatHappened: 'You didn\'t guilt-trip her. But you did feel like you had sacrificed so much. You learned that love isn\'t a transaction.',
                couldHave: 'If you had guilted her, you would have poisoned everything. Instead, you stayed kind.'
            }]
        }, {
            id: 10,
            year: "Age 15",
            title: "The Toy",
            sceneClass: "scene-birthday",
            image: "assets/images/chapter10.jpg",
            narrative: `Her birthday came. You bought her a toy. You teased her a little. But she didn't like it. <span class="highlight">You begged. And begged.</span>`,
            objects: [
                { id: 'gift2', icon: '🎁', label: 'The Gift', hint: 'Click to give it', clickable: true },
                { id: 'tease2', icon: '😏', label: 'Tease Her', hint: 'Click to joke around', clickable: true },
                { id: 'apology2', icon: '🙏', label: 'Beg', hint: 'Click to apologize', clickable: true }
            ],
            interactions: {
                'gift2': { responses: ['She opens it. She forces a smile.', 'You know she doesn\'t like it.'], required: 2 },
                'tease2': { responses: ['You make a joke. She frowns.', 'She walks away.'], required: 1 },
                'apology2': { responses: ['You say sorry. She nods.', 'But the damage is done.'], required: 1 }
            },
            choices: [{
                id: 'g10',
                label: 'Genuine',
                icon: '💚',
                text: 'Apologize sincerely. "I\'m sorry. I was just playing."',
                type: 'genuine',
                outcome: 'She forgives you. Your friendship survives.',
                story: 'You apologized sincerely. She forgave you.',
                whatHappened: 'You did apologize. You begged. You didn\'t understand what you did wrong. You tried to fix it.',
                couldHave: 'You could have doubled down and blamed her. Instead, you took responsibility. That took maturity.'
            }, {
                id: 'c10',
                label: 'Control',
                icon: '🖤',
                text: '"You\'re overreacting. It was just a joke."',
                type: 'control',
                outcome: 'She feels crazy. You feel in control.',
                story: 'You gaslit her. She felt crazy.',
                whatHappened: 'You didn\'t gaslight her. But you did feel frustrated. You learned that communication is key.',
                couldHave: 'If you had gaslit her, you would have lost her forever. Instead, you tried to understand.'
            }]
        }, {
            id: 11,
            year: "Age 16",
            title: "The Confession",
            sceneClass: "scene-darkroom",
            image: "assets/images/chapter11.jpg",
            narrative: `You begged for months. And then the truth came out: <span class="highlight">she loved someone else</span>. You were heartbroken.`,
            objects: [
                { id: 'truth2', icon: '💔', label: 'The Truth', hint: 'Click to accept it', clickable: true },
                { id: 'tears2', icon: '😢', label: 'Your Tears', hint: 'Click to cry', clickable: true },
                { id: 'door2', icon: '🚪', label: 'The Door', hint: 'Click to walk away', clickable: true }
            ],
            interactions: {
                'truth2': { responses: ['She says it. You can\'t breathe.', 'Your world shatters.'], required: 2 },
                'tears2': { responses: ['They fall. You don\'t stop them.', 'It\'s all you can do.'], required: 1 },
                'door2': { responses: ['You open it. The world outside is cold.', 'You step through.'], required: 1 }
            },
            choices: [{
                id: 'g11',
                label: 'Genuine',
                icon: '💚',
                text: '"I understand. I want you to be happy."',
                type: 'genuine',
                outcome: 'You walk away with dignity.',
                story: 'You accepted it. You walked away with dignity.',
                whatHappened: 'You were devastated. You felt like you lost everything. But you survived. You kept going.',
                couldHave: 'You could have become bitter and angry. Instead, you grieved and eventually healed.'
            }, {
                id: 'c11',
                label: 'Control',
                icon: '🖤',
                text: '"You\'ll regret this. You made a mistake."',
                type: 'control',
                outcome: 'She feels scared. You become obsessed.',
                story: 'You threatened her. She felt scared.',
                whatHappened: 'You didn\'t threaten her. But you felt like lashing out. You learned that pain doesn\'t justify cruelty.',
                couldHave: 'If you had let anger take over, you would have hurt her. Instead, you chose to walk away.'
            }]
        }, {
            id: 12,
            year: "Age 17",
            title: "The Escape",
            sceneClass: "scene-itclass",
            image: "assets/images/chapter12.jpg",
            narrative: `Senior high. New school. New friends. IT became your passion. <span class="highlight">You were moving forward.</span>`,
            objects: [
                { id: 'code2', icon: '💻', label: 'Your Code', hint: 'Click to type', clickable: true },
                { id: 'team3', icon: '👨‍💻', label: 'Your Team', hint: 'Click to collaborate', clickable: true },
                { id: 'future3', icon: '🚀', label: 'The Future', hint: 'Click to dream', clickable: true }
            ],
            interactions: {
                'code2': { responses: ['You write a beautiful function.', 'It works. You smile.'], required: 2 },
                'team3': { responses: ['They high-five you.', 'You belong here.'], required: 1 },
                'future3': { responses: ['You imagine what\'s next.', 'The possibilities are endless.'], required: 1 }
            },
            choices: [{
                id: 'g12',
                label: 'Genuine',
                icon: '💚',
                text: '"Because I love creating things."',
                type: 'genuine',
                outcome: 'You found your passion. Your friend is inspired.',
                story: 'You shared your passion. Your friend was inspired.',
                whatHappened: 'You discovered IT. You fell in love with coding. You found your purpose.',
                couldHave: 'You could have stayed stuck in the past. Instead, you found a new path forward.'
            }, {
                id: 'c12',
                label: 'Control',
                icon: '🖤',
                text: '"Because I want to be better than everyone."',
                type: 'control',
                outcome: 'Competition. You push others away.',
                story: 'You chose competition. You pushed others away.',
                whatHappened: 'You competed, but you also collaborated. You learned that success is better when shared.',
                couldHave: 'If you had only cared about winning, you would have lost the joy of creation.'
            }]
        }, {
            id: 13,
            year: "Age 18",
            title: "The Rise",
            sceneClass: "scene-college",
            image: "assets/images/chapter13.jpg",
            narrative: `College. You competed—nationally, internationally. Cybersecurity became your battlefield. <span class="highlight">Life knocked you down, but you got back up.</span>`,
            objects: [
                { id: 'trophy4', icon: '🏆', label: 'The Trophy', hint: 'Click to win', clickable: true },
                { id: 'hack2', icon: '🔒', label: 'The Hack', hint: 'Click to solve it', clickable: true },
                { id: 'team4', icon: '🤝', label: 'Your Teammates', hint: 'Click to celebrate', clickable: true }
            ],
            interactions: {
                'trophy4': { responses: ['You hold it high. You earned this.', 'The crowd cheers.'], required: 2 },
                'hack2': { responses: ['You find the vulnerability.', 'You exploit it. Victory.'], required: 1 },
                'team4': { responses: ['They lift you up. You\'re not alone.', 'You did this together.'], required: 1 }
            },
            choices: [{
                id: 'g13',
                label: 'Genuine',
                icon: '💚',
                text: '"We did this together. I couldn\'t have done it without you."',
                type: 'genuine',
                outcome: 'Your teammates love you. You share the glory.',
                story: 'You shared the glory. Your teammates loved you.',
                whatHappened: 'You competed and won. You shared the success with your team. You learned that true victory is shared.',
                couldHave: 'You could have taken all the credit. Instead, you lifted others up with you.'
            }, {
                id: 'c13',
                label: 'Control',
                icon: '🖤',
                text: '"I carried this team."',
                type: 'control',
                outcome: 'Your teammates resent you.',
                story: 'You took the credit. Your teammates resented you.',
                whatHappened: 'You didn\'t take all the credit. You learned that arrogance destroys relationships.',
                couldHave: 'If you had been arrogant, you would have lost your team. Instead, you built lasting bonds.'
            }]
        }, {
            id: 14,
            year: "Age 18.5",
            title: "The Discovery",
            sceneClass: "scene-college",
            image: "assets/images/chapter14.jpg",
            narrative: `You were still in college, still hungry to prove yourself. Then it happened — you found a <span class="gold">critical vulnerability</span> in a company's system. A simple injection flaw that could expose thousands of customer records. Your heart raced. You had a choice: report it responsibly... or exploit it for personal gain. <span class="highlight">This was the moment that defined your career.</span>`,
            objects: [
                { id: 'code3', icon: '💻', label: 'The Vulnerability', hint: 'Click to analyze it', clickable: true },
                { id: 'company', icon: '🏢', label: 'The Company', hint: 'Click to see what\'s at stake', clickable: true },
                { id: 'ethics', icon: '⚖️', label: 'Your Morals', hint: 'Click to decide', clickable: true }
            ],
            interactions: {
                'code3': { responses: ['You find the injection point. It\'s wide open.', 'You can see the database. This is dangerous.'], required: 2 },
                'company': { responses: ['Thousands of customers. Personal data. Credit cards.', 'They have no idea this exists.'], required: 1 },
                'ethics': { responses: ['The right thing to do is report it.', 'But nobody would know if you didn\'t.'], required: 1 }
            },
            choices: [{
                id: 'g14',
                label: 'Genuine',
                icon: '💚',
                text: '"I\'ll report it responsibly. This could save thousands of people from harm."',
                type: 'genuine',
                outcome: 'You report the vulnerability. The company fixes it. They offer you a job.',
                story: 'You chose integrity over profit. You reported it. They were grateful. You slept well that night.',
                whatHappened: 'You found a real vulnerability. You reported it. The company was grateful. You realized that cybersecurity is about protecting people, not just winning competitions.',
                couldHave: 'You could have kept it secret. You could have sold it. But you chose to do the right thing. That decision shaped your career.'
            }, {
                id: 'c14',
                label: 'Control',
                icon: '🖤',
                text: '"I found it first. I deserve something for this. Maybe I can use this."',
                type: 'control',
                outcome: 'You exploit the vulnerability. You get money. But you lose your integrity.',
                story: 'You chose the easy path. You got what you wanted. But something felt empty.',
                whatHappened: 'You didn\'t do this. But you thought about it. You realized that integrity is worth more than any paycheck.',
                couldHave: 'If you had exploited it, you would have made money. But you would have lost yourself. You chose the harder path — and it made you who you are.'
            }]
        }, {
            id: 15,
            year: "Age 19",
            title: "The Decision",
            sceneClass: "scene-mirror",
            image: "assets/images/chapter15.jpg",
            narrative: `19 years. A boy became a man. From 1st grade puppy love to discovering vulnerabilities in billion-dollar companies. You've loved, lost, manipulated, regretted, risen, and fought. <span class="highlight">Now you stand at the crossroads. Who are you going to be?</span>`,
            objects: [
                { id: 'mirror2', icon: '🪞', label: 'Your Reflection', hint: 'Click to look deep', clickable: true },
                { id: 'past2', icon: '📖', label: 'Your Past', hint: 'Click to remember', clickable: true },
                { id: 'future4', icon: '🌟', label: 'Your Future', hint: 'Click to choose', clickable: true }
            ],
            interactions: {
                'mirror2': { responses: ['You see yourself. Really see yourself.', 'You\'ve changed.'], required: 2 },
                'past2': { responses: ['You remember 1st grade. The rainbow. The vulnerability.', 'You smile. You\'ve come so far.'], required: 1 },
                'future4': { responses: ['It\'s bright. It\'s yours.', 'You just have to reach for it.'], required: 1 }
            },
            choices: [{
                id: 'g15',
                label: 'Genuine',
                icon: '💚',
                text: 'A man who learned. Who grew. Who protected others.',
                type: 'genuine',
                outcome: 'Freedom. Peace. A new beginning.',
                story: 'You chose to grow. You chose to protect. You are free.',
                whatHappened: 'You are still growing. You have let go of the past. You are ready for what\'s next.',
                couldHave: 'You could have stayed trapped in the past. Instead, you chose to become something new.'
            }, {
                id: 'c15',
                label: 'Control',
                icon: '🖤',
                text: 'A man who takes what he wants. Who never gives up.',
                type: 'control',
                outcome: 'The chase continues. You never stop.',
                story: 'You chose the chase. You never stopped.',
                whatHappened: 'You could have become obsessed. But you chose to let go. You chose peace.',
                couldHave: 'If you had kept chasing, you would have lost yourself. Instead, you found yourself.'
            }]
        }];

        // ================================================================
        //  GAME STATE
        // ================================================================

        let state = {
            currentChapter: 0,
            genuineScore: 0,
            controlScore: 0,
            choices: [],
            gameComplete: false,
            interactionCounts: {},
            hasCompletedInteraction: false,
            isTransitioning: false
        };

        // ================================================================
        //  DOM REFS
        // ================================================================

        const narrativeEl = document.getElementById('narrative');
        const choicesEl = document.getElementById('choices');
        const interactiveArea = document.getElementById('interactive-area');
        const chapterNumEl = document.getElementById('chapter-num');
        const chapterYearEl = document.getElementById('chapter-year');
        const sceneTitleEl = document.getElementById('scene-title');
        const sceneSubtitleEl = document.getElementById('scene-subtitle');
        const genuineScoreEl = document.getElementById('genuine-score');
        const controlScoreEl = document.getElementById('control-score');
        const sceneBg = document.getElementById('scene-bg');
        const progressBar = document.getElementById('progress-bar');
        const endingScreen = document.getElementById('ending-screen');
        const taskComplete = document.getElementById('task-complete');
        const restartBtn = document.getElementById('restart-btn');
        const reflectBtn = document.getElementById('reflect-btn');
        const resetBtn = document.getElementById('reset-btn');
        const journalToggle = document.getElementById('journal-toggle');
        const journalModal = document.getElementById('journal-modal');
        const journalEntries = document.getElementById('journal-entries');
        const journalClose = document.getElementById('journal-close');
        const particlesContainer = document.getElementById('particles');
        const reflectionList = document.getElementById('reflection-list');
        const sceneImage = document.getElementById('scene-image');
        const imageContainer = document.getElementById('scene-image-container');
        const imagePlaceholder = document.getElementById('image-placeholder');

        // ================================================================
        //  CORE FUNCTIONS
        // ================================================================

        function loadChapter(index) {
            if (index >= chapters.length) {
                showEnding();
                return;
            }

            const chapter = chapters[index];
            state.currentChapter = index;
            state.hasCompletedInteraction = false;
            state.isTransitioning = false;
            state.interactionCounts = {};

            // Update HUD
            chapterNumEl.textContent = index + 1;
            chapterYearEl.textContent = chapter.year;
            sceneTitleEl.textContent = chapter.title;
            sceneSubtitleEl.textContent = `${chapter.year}`;
            updateScores();
            updateProgress();

            // Update scene background
            sceneBg.className = chapter.sceneClass + ' heartbeat-border';

            // Load image
            if (chapter.image && chapter.image !== '') {
                sceneImage.src = chapter.image;
                sceneImage.onload = function() {
                    sceneImage.classList.add('show');
                    imageContainer.classList.add('has-image');
                    imagePlaceholder.style.display = 'none';
                };
                sceneImage.onerror = function() {
                    sceneImage.classList.remove('show');
                    imageContainer.classList.remove('has-image');
                    imagePlaceholder.style.display = 'flex';
                };
            } else {
                sceneImage.classList.remove('show');
                imageContainer.classList.remove('has-image');
                imagePlaceholder.style.display = 'flex';
            }

            // Narrative
            narrativeEl.innerHTML = chapter.narrative;
            narrativeEl.className = 'fade-in';

            // Build interactive objects
            interactiveArea.innerHTML = '';
            chapter.objects.forEach(obj => {
                const el = document.createElement('div');
                el.className = 'interactive-object';
                el.dataset.id = obj.id;
                el.innerHTML = `
                    <span class="obj-icon">${obj.icon}</span>
                    <div class="obj-label">${obj.label}</div>
                    <div class="obj-hint">${obj.hint}</div>
                `;
                el.addEventListener('click', () => handleInteraction(obj.id, chapter));
                interactiveArea.appendChild(el);
            });

            // Clear choices
            choicesEl.innerHTML = '';
            taskComplete.classList.remove('active');
            endingScreen.style.display = 'none';
            document.getElementById('scene-area').style.display = 'block';

            // Reset interaction counts
            chapter.objects.forEach(obj => {
                state.interactionCounts[obj.id] = 0;
            });

            // Update music based on chapter mood
            const moods = {
                'classroom': 'gentle',
                'schoolyard': 'hopeful',
                'stage': 'hopeful',
                'hallway': 'gentle',
                'gym': 'melancholy',
                'newchool': 'hopeful',
                'digital': 'dark',
                'park': 'gentle',
                'birthday': 'hopeful',
                'darkroom': 'melancholy',
                'itclass': 'hopeful',
                'college': 'triumphant',
                'mirror': 'gentle',
                'taekwondo': 'triumphant'
            };

            const mood = moods[chapter.sceneClass.replace('scene-', '')] || 'gentle';
            MusicEngine.setPattern(mood);

            // Heartbeat sound
            SoundEngine.play('heartbeat');
            window.scrollTo(0, 0);
        }

        function handleInteraction(objId, chapter) {
            if (state.isTransitioning || state.hasCompletedInteraction) return;

            SoundEngine.play('click');

            const interaction = chapter.interactions[objId];
            if (!interaction) return;

            state.interactionCounts[objId] = (state.interactionCounts[objId] || 0) + 1;
            const count = state.interactionCounts[objId];

            const responseIndex = Math.min(count - 1, interaction.responses.length - 1);
            const response = interaction.responses[responseIndex];

            // Show response in narrative
            narrativeEl.innerHTML = `<span class="highlight">${response}</span>`;

            // Visual feedback
            const objElements = interactiveArea.querySelectorAll('.interactive-object');
            objElements.forEach(el => {
                if (el.dataset.id === objId) {
                    el.classList.add('selected');
                    spawnParticles(el);
                }
            });

            // Update click count
            const required = interaction.required || 1;
            objElements.forEach(el => {
                if (el.dataset.id === objId) {
                    const existing = el.querySelector('.click-count');
                    if (existing) existing.remove();
                    if (count < required) {
                        const badge = document.createElement('span');
                        badge.className = 'click-count';
                        badge.textContent = count + '/' + required;
                        el.appendChild(badge);
                    } else {
                        el.classList.add('done');
                        const check = document.createElement('span');
                        check.className = 'click-count';
                        check.textContent = '✓';
                        check.style.background = '#7ec8a0';
                        el.appendChild(check);
                    }
                }
            });

            // Check if all interactions complete
            let allDone = true;
            chapter.objects.forEach(obj => {
                const req = chapter.interactions[obj.id]?.required || 1;
                const c = state.interactionCounts[obj.id] || 0;
                if (c < req) allDone = false;
            });

            if (allDone && !state.hasCompletedInteraction) {
                state.hasCompletedInteraction = true;
                SoundEngine.play('success');
                taskComplete.classList.add('active');

                setTimeout(() => {
                    taskComplete.classList.remove('active');
                    showChoices(chapter);
                }, 1000);
            }

            // Reset narrative after delay
            setTimeout(() => {
                if (!state.hasCompletedInteraction) {
                    narrativeEl.innerHTML = chapter.narrative;
                }
                objElements.forEach(el => {
                    el.classList.remove('selected');
                });
            }, 1200);
        }

        function showChoices(chapter) {
            choicesEl.innerHTML = '';
            chapter.choices.forEach((choice, i) => {
                const btn = document.createElement('button');
                btn.className = `choice-btn ${choice.type}`;
                btn.innerHTML = `
                    <span class="icon">${choice.icon}</span>
                    <span>
                        <span class="label">${choice.label}</span>
                        <span class="text">${choice.text}</span>
                    </span>
                `;
                btn.addEventListener('click', () => makeChoice(choice, chapter));
                choicesEl.appendChild(btn);

                // Animate in
                setTimeout(() => {
                    btn.style.opacity = '0';
                    btn.style.transform = 'translateY(12px)';
                    setTimeout(() => {
                        btn.style.transition = 'all 0.3s ease';
                        btn.style.opacity = '1';
                        btn.style.transform = 'translateY(0)';
                    }, 50);
                }, i * 120);
            });
        }

        function makeChoice(choice, chapter) {
            if (state.isTransitioning) return;
            state.isTransitioning = true;

            SoundEngine.play('click');

            document.querySelectorAll('.choice-btn').forEach(b => b.disabled = true);

            if (choice.type === 'genuine') {
                state.genuineScore += 1;
            } else {
                state.controlScore += 1;
            }

            state.choices.push({
                chapter: state.currentChapter + 1,
                type: choice.type,
                story: choice.story,
                year: chapter.year,
                title: chapter.title,
                whatHappened: choice.whatHappened || 'This was a meaningful moment in your journey.',
                couldHave: choice.couldHave || 'You made the choice that felt right at the time.'
            });

            updateScores();
            updateProgress();

            narrativeEl.innerHTML = `
                <span class="highlight">${choice.icon} ${choice.outcome}</span>
                <br><br>
                <span style="font-size:15px;color:#b8927a;font-style:italic;">${choice.story}</span>
            `;

            // Special gold medal celebration
            if (chapter.title === "The Warrior" && choice.type === 'genuine') {
                SoundEngine.play('gold');
                spawnCelebration();
                setTimeout(spawnCelebration, 500);
            } else {
                spawnCelebration();
            }

            setTimeout(() => {
                state.isTransitioning = false;
                loadChapter(state.currentChapter + 1);
            }, 1800);
        }

        // ================================================================
        //  PARTICLES
        // ================================================================

        function spawnParticles(element) {
            const rect = element.getBoundingClientRect();
            const containerRect = particlesContainer.getBoundingClientRect();
            const colors = ['#d4af37', '#7ec8a0', '#c0392b', '#f0e6d3', '#b8927a'];

            for (let i = 0; i < 6; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                const size = 4 + Math.random() * 8;
                const x = rect.left - containerRect.left + rect.width / 2 + (Math.random() - 0.5) * 50;
                const y = rect.top - containerRect.top + rect.height / 2 + (Math.random() - 0.5) * 50;
                particle.style.width = size + 'px';
                particle.style.height = size + 'px';
                particle.style.left = x + 'px';
                particle.style.top = y + 'px';
                particle.style.background = colors[Math.floor(Math.random() * colors.length)];
                particle.style.boxShadow = `0 0 12px ${colors[Math.floor(Math.random() * colors.length)]}`;
                particlesContainer.appendChild(particle);
                setTimeout(() => particle.remove(), 1500);
            }
        }

        function spawnCelebration() {
            const colors = ['#d4af37', '#7ec8a0', '#c0392b', '#f0e6d3', '#b8927a', '#ffd700', '#ff6b6b'];
            for (let i = 0; i < 20; i++) {
                setTimeout(() => {
                    const particle = document.createElement('div');
                    particle.className = 'particle';
                    const size = 4 + Math.random() * 10;
                    const x = Math.random() * 100;
                    const y = 10 + Math.random() * 70;
                    particle.style.width = size + 'px';
                    particle.style.height = size + 'px';
                    particle.style.left = x + '%';
                    particle.style.top = y + '%';
                    particle.style.background = colors[Math.floor(Math.random() * colors.length)];
                    particle.style.boxShadow = `0 0 20px ${colors[Math.floor(Math.random() * colors.length)]}`;
                    particle.style.animationDuration = (1 + Math.random()) + 's';
                    particlesContainer.appendChild(particle);
                    setTimeout(() => particle.remove(), 2000);
                }, i * 40);
            }
        }

        // ================================================================
        //  UI UPDATES
        // ================================================================

        function updateScores() {
            genuineScoreEl.textContent = state.genuineScore;
            controlScoreEl.textContent = state.controlScore;
        }

        function updateProgress() {
            const progress = ((state.currentChapter) / (chapters.length - 1)) * 100;
            progressBar.style.width = Math.min(progress, 100) + '%';
        }

        // ================================================================
        //  ENDINGS WITH REFLECTION
        // ================================================================

        function showEnding() {
            const g = state.genuineScore;
            const c = state.controlScore;

            let ending = { icon: '🕊️', title: 'True Freedom', subtitle: 'You let go of the past.',
                desc: 'After everything—the love, the pain, the mistakes—you chose to grow.' };

            if (g >= 8 && c <= 3) {
                ending = { icon: '🕊️', title: 'True Freedom', subtitle: 'You let go of the past.',
                    desc: 'You chose to grow. You chose to let go. You are free. The past no longer defines you.' };
            } else if (c >= 8 && g <= 3) {
                ending = { icon: '🔥', title: 'The Forever Chase', subtitle: 'You won. But was it worth it?',
                    desc: 'You got what you wanted. But the prize was hollow. You\'re still chasing, still obsessed. The chase never ends.' };
            } else if (g >= 6 && c >= 6) {
                ending = { icon: '🌱', title: 'The Awakening', subtitle: 'Both light and dark.',
                    desc: 'You accepted both your light and dark sides. You\'re not perfect—but you\'re trying. You\'ll keep moving forward, better and wiser.' };
            } else if (g <= 3 && c <= 3) {
                ending = { icon: '💀', title: 'The Prisoner', subtitle: 'Stuck in the past.',
                    desc: 'You didn\'t choose at all. You let life happen to you. You\'re stuck in the past, reliving the same pain over and over.' };
            } else if (c >= 7 && g <= 4) {
                ending = { icon: '💔', title: 'The Regret', subtitle: 'You destroyed everything.',
                    desc: 'Your manipulation cost you everything. You lost her. You lost yourself. You live with the guilt forever.' };
            } else if (g >= 7 && c <= 4) {
                ending = { icon: '🌟', title: 'The Legend', subtitle: 'Your story inspires others.',
                    desc: 'You became a beacon of hope. Your story—the pain, the growth—inspires everyone who hears it. You are a legend.' };
            }

            SoundEngine.play('ending');

            // Change music to triumphant ending
            MusicEngine.setPattern('triumphant');

            document.getElementById('scene-area').style.display = 'none';
            endingScreen.style.display = 'block';
            document.getElementById('ending-icon').textContent = ending.icon;
            document.getElementById('ending-title').textContent = ending.title;
            document.getElementById('ending-subtitle').textContent = ending.subtitle;
            document.getElementById('ending-desc').textContent = ending.desc;

            // Build reflection
            buildReflection();

            state.gameComplete = true;
            saveGame();
        }

        function buildReflection() {
            let html = '';
            state.choices.forEach(entry => {
                const icon = entry.type === 'genuine' ? '💚' : '🖤';
                const typeClass = entry.type === 'genuine' ? 'genuine' : 'control';
                html += `
                    <div class="reflection-item">
                        <div class="ref-chapter">Chapter ${entry.chapter} · ${entry.year} — ${entry.title}</div>
                        <div>You chose: <span class="ref-choice ${typeClass}">${icon} ${entry.type.toUpperCase()}</span></div>
                        <div class="ref-what-happened">📌 What happened: ${entry.whatHappened || 'This was a real moment in your life.'}</div>
                        <div class="ref-could-have">💭 What could have been: ${entry.couldHave || 'You made the choice that felt right.'}</div>
                    </div>
                `;
            });

            html += `
                <div style="text-align:center;color:#d4af37;padding:12px 0 0 0;font-size:14px;border-top:1px solid rgba(180,120,80,0.1);margin-top:10px;">
                    💚 Genuine Score: ${state.genuineScore} &nbsp;|&nbsp; 🖤 Control Score: ${state.controlScore}
                </div>
            `;

            reflectionList.innerHTML = html;
        }

        // ================================================================
        //  SAVE / LOAD
        // ================================================================

        function saveGame() {
            const data = {
                currentChapter: state.currentChapter,
                genuineScore: state.genuineScore,
                controlScore: state.controlScore,
                choices: state.choices,
                gameComplete: state.gameComplete
            };
            try {
                localStorage.setItem('heartbeats_save', JSON.stringify(data));
            } catch (e) {}
        }

        function loadGame() {
            try {
                const raw = localStorage.getItem('heartbeats_save');
                if (!raw) return false;
                const data = JSON.parse(raw);
                state.currentChapter = data.currentChapter || 0;
                state.genuineScore = data.genuineScore || 0;
                state.controlScore = data.controlScore || 0;
                state.choices = data.choices || [];
                state.gameComplete = data.gameComplete || false;
                return true;
            } catch (e) {
                return false;
            }
        }

        // ================================================================
        //  RESET FUNCTION
        // ================================================================

        function resetGame() {
            if (!confirm('Reset all progress? This cannot be undone.')) return;

            localStorage.removeItem('heartbeats_save');

            state = {
                currentChapter: 0,
                genuineScore: 0,
                controlScore: 0,
                choices: [],
                gameComplete: false,
                interactionCounts: {},
                hasCompletedInteraction: false,
                isTransitioning: false
            };

            endingScreen.style.display = 'none';
            document.getElementById('scene-area').style.display = 'block';

            updateScores();
            updateProgress();
            updateJournal();

            // Restart music
            MusicEngine.stop();
            setTimeout(() => {
                MusicEngine.start();
            }, 200);

            loadChapter(0);
            window.scrollTo(0, 0);
        }

        // ================================================================
        //  JOURNAL
        // ================================================================

        function updateJournal() {
            if (state.choices.length === 0) {
                journalEntries.innerHTML = `
                    <div style="text-align:center;color:#b8927a;padding:30px 0;">
                        No memories yet. Start your journey to fill this journal.
                    </div>
                `;
                return;
            }

            let html = '';
            state.choices.forEach(entry => {
                const icon = entry.type === 'genuine' ? '💚' : '🖤';
                html += `
                    <div class="journal-entry">
                        <div class="chapter-label">Chapter ${entry.chapter} · ${entry.year} — ${entry.title}</div>
                        <div>${icon} <span class="choice-made">${entry.type.toUpperCase()}</span>: ${entry.story}</div>
                    </div>
                `;
            });
            journalEntries.innerHTML = html;
        }

        // ================================================================
        //  EVENT LISTENERS
        // ================================================================

        restartBtn.addEventListener('click', resetGame);
        resetBtn.addEventListener('click', resetGame);

        reflectBtn.addEventListener('click', () => {
            updateJournal();
            journalModal.classList.add('active');
        });

        journalToggle.addEventListener('click', () => {
            updateJournal();
            journalModal.classList.add('active');
        });

        journalClose.addEventListener('click', () => {
            journalModal.classList.remove('active');
        });

        journalModal.addEventListener('click', (e) => {
            if (e.target === journalModal) {
                journalModal.classList.remove('active');
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                journalModal.classList.remove('active');
            }
        });

        // Music controls
        const musicToggle = document.getElementById('music-toggle');
        const volumeSlider = document.getElementById('volume-slider');

        musicToggle.addEventListener('click', () => {
            const muted = MusicEngine.toggleMute();
            musicToggle.textContent = muted ? '🔇 Music' : '🔊 Music';
        });

        volumeSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            MusicEngine.setVolume(val);
        });

        // Start music on first user interaction
        document.addEventListener('click', () => {
            MusicEngine.start();
        }, { once: true });

        // ================================================================
        //  INIT
        // ================================================================

        function init() {
            document.addEventListener('click', () => {
                SoundEngine.init();
            }, { once: true });

            const hasSave = loadGame();

            if (hasSave && state.gameComplete) {
                document.getElementById('scene-area').style.display = 'none';
                endingScreen.style.display = 'block';
                document.getElementById('ending-icon').textContent = '📖';
                document.getElementById('ending-title').textContent = 'Your Story';
                document.getElementById('ending-subtitle').textContent = 'Continue your journey.';
                document.getElementById('ending-desc').textContent = 'You\'ve already completed this journey. Click "Start Again" to relive it.';
                updateScores();
                updateProgress();
                buildReflection();
                return;
            }

            if (hasSave && !state.gameComplete) {
                loadChapter(state.currentChapter);
            } else {
                loadChapter(0);
            }

            updateScores();
            updateProgress();
            updateJournal();
        }

        init();
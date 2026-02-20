// Game state
const game = {
    score: 0,
    balls: 0,
    wickets: 0,
    maxBalls: 6,  // 1 over = 6 balls
    maxWickets: 1, // 1 wicket only
    isGameOver: false,
    isBallInProgress: false,
    ballComing: false,
    timingPosition: 0,
    timingDirection: 1,
    timingSpeed: 2.5,
    ballSpeed: 0,
    ballType: 'normal'
};

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game elements
const scoreEl = document.getElementById('score');
const ballsEl = document.getElementById('balls');
const wicketsEl = document.getElementById('wickets');
const resultEl = document.getElementById('resultMessage');
const restartBtn = document.getElementById('restartBtn');
const timingIndicator = document.getElementById('timingIndicator');
const shotButtons = document.querySelectorAll('.shot-btn');
const bigMessageEl = document.getElementById('bigMessage');

// Game objects - POV from behind batsman
let ball = null;
let batsman = { x: canvas.width / 2, y: canvas.height - 130 }; // Bottom center
let bowler = { x: canvas.width / 2, y: 110, armAngle: 0 }; // Top center
let stumps = { x: canvas.width / 2 - 20, y: canvas.height - 155 };
let crowd = [];
let ballTrail = [];
let fielders = [];
let pitchMarks = []; // Static pitch wear marks

// Initialize crowd
function initCrowd() {
    // Crowd around the stadium
    for (let i = 0; i < 80; i++) {
        crowd.push({
            x: Math.random() * canvas.width,
            y: Math.random() * 60 + 5,
            size: Math.random() * 4 + 2,
            color: `hsl(${Math.random() * 360}, 70%, 60%)`
        });
    }
}

// Initialize pitch marks (static)
function initPitchMarks() {
    pitchMarks = [];
    for (let i = 0; i < 12; i++) {
        pitchMarks.push({
            x: canvas.width / 2 + (Math.random() - 0.5) * 110,
            y: 270 + Math.random() * 350,
            width: 20,
            height: 10,
            rotation: Math.random() * Math.PI
        });
    }
}

// Initialize fielders
function initFielders() {
    fielders = [
        // Close fielders
        { x: canvas.width / 2 - 160, y: 370, name: 'Point' },
        { x: canvas.width / 2 + 160, y: 370, name: 'Cover' },
        { x: canvas.width / 2 - 110, y: 420, name: 'Square Leg' },
        { x: canvas.width / 2 + 110, y: 420, name: 'Mid Off' },
        
        // Mid fielders
        { x: canvas.width / 2 - 240, y: 320, name: 'Deep Point' },
        { x: canvas.width / 2 + 240, y: 320, name: 'Deep Cover' },
        { x: canvas.width / 2 - 190, y: 470, name: 'Mid Wicket' },
        { x: canvas.width / 2 + 190, y: 470, name: 'Mid On' },
        
        // Boundary fielders
        { x: canvas.width / 2 - 340, y: 270, name: 'Third Man' },
        { x: canvas.width / 2 + 340, y: 270, name: 'Long Off' },
        { x: canvas.width / 2, y: 240, name: 'Long On' }
    ];
}

// Initialize game
function init() {
    initCrowd();
    initFielders();
    initPitchMarks();
    drawScene();
    startTimingBar();
    setupEventListeners();
    setTimeout(deliverBall, 1500);
}

function setupEventListeners() {
    // Mouse/Click controls
    shotButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (game.ballComing && !game.isBallInProgress && !game.isGameOver) {
                playShot(btn.dataset.shot);
            }
        });
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (game.ballComing && !game.isBallInProgress && !game.isGameOver) {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                playShot('offside');
                // Visual feedback
                document.querySelector('[data-shot="offside"]').classList.add('active');
                setTimeout(() => {
                    document.querySelector('[data-shot="offside"]').classList.remove('active');
                }, 200);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                playShot('onside');
                // Visual feedback
                document.querySelector('[data-shot="onside"]').classList.add('active');
                setTimeout(() => {
                    document.querySelector('[data-shot="onside"]').classList.remove('active');
                }, 200);
            }
        }
    });

    restartBtn.addEventListener('click', resetGame);
}

function startTimingBar() {
    setInterval(() => {
        if (!game.isGameOver && game.ballComing && !game.isBallInProgress) {
            // Adjust timing bar speed based on ball speed
            let adjustedSpeed = game.timingSpeed;
            if (ball && ball.speedVariation) {
                if (ball.speedVariation === 'express') {
                    adjustedSpeed = 4.0; // Very fast
                } else if (ball.speedVariation === 'fast') {
                    adjustedSpeed = 3.5; // Fast
                } else if (ball.speedVariation === 'medium') {
                    adjustedSpeed = 3.0; // Medium
                } else if (ball.speedVariation === 'slow-medium') {
                    adjustedSpeed = 2.5; // Slow-medium
                } else if (ball.speedVariation === 'slow') {
                    adjustedSpeed = 1.5; // Slow (much easier timing)
                }
            }
            
            game.timingPosition += game.timingDirection * adjustedSpeed;
            
            if (game.timingPosition >= 100) {
                game.timingPosition = 100;
                game.timingDirection = -1;
            } else if (game.timingPosition <= 0) {
                game.timingPosition = 0;
                game.timingDirection = 1;
            }
            
            timingIndicator.style.left = game.timingPosition + '%';
        }
    }, 20);
}

function deliverBall() {
    if (game.isGameOver || game.ballComing || game.isBallInProgress) return;
    
    game.ballComing = true;
    enableButtons();
    
    // Vary ball types with different speeds
    const ballTypeRandom = Math.random();
    let ballType, speedVariation;
    
    if (ballTypeRandom < 0.15) {
        ballType = 'yorker';
        speedVariation = 'fast'; // Fast yorker
    } else if (ballTypeRandom < 0.25) {
        ballType = 'bouncer';
        speedVariation = 'express'; // Very fast bouncer
    } else if (ballTypeRandom < 0.35) {
        ballType = 'slower-ball';
        speedVariation = 'slow'; // Slower ball to deceive
    } else if (ballTypeRandom < 0.5) {
        ballType = 'normal';
        speedVariation = 'fast'; // Fast delivery
    } else if (ballTypeRandom < 0.65) {
        ballType = 'normal';
        speedVariation = 'medium'; // Medium pace
    } else {
        ballType = 'normal';
        speedVariation = 'slow-medium'; // Slow-medium pace
    }
    
    game.ballType = ballType;
    
    // Determine ball line (offside or onside)
    const lineRandom = Math.random();
    let targetX;
    let ballLine;
    
    if (lineRandom < 0.4) {
        // Outside off (right side from batsman's view)
        targetX = batsman.x + 30 + Math.random() * 50;
        ballLine = 'outside-off';
    } else if (lineRandom < 0.7) {
        // On stumps
        targetX = batsman.x + (Math.random() - 0.5) * 30;
        ballLine = 'stumps';
    } else {
        // Leg side (left side from batsman's view)
        targetX = batsman.x - 30 - Math.random() * 50;
        ballLine = 'leg-side';
    }
    
    let targetY;
    let ballSpeed;
    
    // Set speed and trajectory based on ball type and speed variation
    // Increased speeds for larger pitch (1400x800)
    if (ballType === 'yorker') {
        targetY = batsman.y + 10;
        ballSpeed = speedVariation === 'fast' ? 18 : 16;
    } else if (ballType === 'bouncer') {
        targetY = batsman.y - 100;
        ballSpeed = speedVariation === 'express' ? 21 : 18;
    } else if (ballType === 'slower-ball') {
        targetY = batsman.y - 20;
        ballSpeed = 6 + Math.random() * 2; // Much slower - deceptive
    } else {
        // Normal delivery with speed variations
        targetY = batsman.y - 20;
        if (speedVariation === 'fast') {
            ballSpeed = 16 + Math.random() * 2;
        } else if (speedVariation === 'medium') {
            ballSpeed = 13 + Math.random() * 2;
        } else {
            ballSpeed = 10 + Math.random() * 2;
        }
    }
    
    game.ballSpeed = ballSpeed;
    
    ball = {
        x: bowler.x,
        y: bowler.y + 40,
        targetX: targetX,
        targetY: targetY,
        speed: ballSpeed,
        isDelivery: true,
        rotation: 0,
        scale: 0.3,
        line: ballLine, // Store ball line
        speedVariation: speedVariation // Store speed type
    };
    
    ballTrail = [];
    animateBowlerAction();
    animateDelivery();
}

function animateBowlerAction() {
    let frame = 0;
    const animate = () => {
        if (frame < 10) {
            bowler.armAngle = (frame / 10) * Math.PI;
            frame++;
            requestAnimationFrame(animate);
        } else {
            bowler.armAngle = 0;
        }
    };
    animate();
}

function animateDelivery() {
    let animationId = null;
    
    const animate = () => {
        if (!ball || !ball.isDelivery || game.isBallInProgress) {
            if (animationId) {
                cancelAnimationFrame(animationId);
            }
            return;
        }
        
        drawScene();
        
        if (ball && ball.isDelivery) {
            // Move ball towards batsman (down the screen)
            const totalDistance = batsman.y - bowler.y - 40;
            const progress = (ball.y - bowler.y - 40) / totalDistance;
            
            ball.y += game.ballSpeed;
            ball.x = bowler.x + (ball.targetX - bowler.x) * progress;
            ball.rotation += 0.4;
            ball.scale = 0.3 + progress * 1.2; // Ball gets bigger as it comes closer
            
            // Add to trail
            ballTrail.push({ x: ball.x, y: ball.y, alpha: 1 });
            if (ballTrail.length > 10) ballTrail.shift();
            
            // Draw ball trail
            ballTrail.forEach((point, i) => {
                const alpha = (i / ballTrail.length) * 0.4;
                const size = 4 + (i / ballTrail.length) * 6;
                ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
                ctx.beginPath();
                ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
                ctx.fill();
            });
            
            // Draw ball with spin
            drawBall(ball.x, ball.y, ball.scale, ball.rotation);
            
            // Check if ball reached batsman
            if (ball.y >= batsman.y - 30) {
                if (!game.isBallInProgress) {
                    missedShot();
                }
                return;
            }
            
            animationId = requestAnimationFrame(animate);
        }
    };
    
    animate();
}

function missedShot() {
    game.isBallInProgress = true;
    game.ballComing = false;
    disableButtons();
    
    const isOut = Math.random() < 0.65;
    
    if (isOut) {
        game.wickets++;
        showResult('BOWLED! 🏏', '#ff4444');
        animateStumpsFlying();
    } else {
        showResult('Beaten! 😰', '#ffaa44');
    }
    
    ball = null;
    ballTrail = [];
    game.balls++;
    updateDisplay();
    
    setTimeout(() => {
        if (checkGameOver()) {
            endGame();
        } else {
            game.isBallInProgress = false;
            drawScene();
            setTimeout(deliverBall, 2000);
        }
    }, 2000);
}

function animateStumpsFlying() {
    let stumpPieces = [
        { x: stumps.x, y: stumps.y, vx: -3, vy: -8, rotation: 0 },
        { x: stumps.x + 15, y: stumps.y, vx: 0, vy: -10, rotation: 0 },
        { x: stumps.x + 30, y: stumps.y, vx: 3, vy: -9, rotation: 0 }
    ];
    
    const animate = () => {
        drawScene(true);
        
        let allFallen = true;
        stumpPieces.forEach(piece => {
            piece.x += piece.vx;
            piece.y += piece.vy;
            piece.vy += 0.5;
            piece.rotation += 0.2;
            
            if (piece.y < canvas.height) {
                allFallen = false;
                ctx.save();
                ctx.translate(piece.x, piece.y);
                ctx.rotate(piece.rotation);
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(-3, -25, 6, 50);
                ctx.restore();
            }
        });
        
        if (!allFallen) {
            requestAnimationFrame(animate);
        }
    };
    
    animate();
}

function playShot(shotType) {
    if (!game.ballComing || !ball) return;
    
    game.isBallInProgress = true;
    game.ballComing = false;
    disableButtons();
    
    const timing = game.timingPosition;
    
    // Check for wrong shot selection (outside off ball played to onside)
    const wrongShot = (ball.line === 'outside-off' && shotType === 'onside');
    
    // Check if played too early on slower ball
    const playedEarlyOnSlower = (ball.speedVariation === 'slow' && timing < 35);
    
    let result;
    if (wrongShot) {
        // High chance of getting caught
        result = {
            runs: 0,
            isOut: true,
            isBoundary: false,
            timing: 'wrong-shot',
            isCaught: true
        };
    } else if (playedEarlyOnSlower) {
        // Played too early on slower ball - caught out
        result = {
            runs: 0,
            isOut: true,
            isBoundary: false,
            timing: 'too-early',
            isCaught: true
        };
    } else {
        result = calculateShotResult(shotType, timing, game.ballType, ball.line);
    }
    
    ball.isDelivery = false;
    ballTrail = [];
    animateBatsmanShot(shotType);
    animateShot(result, shotType, () => {
        // Check if it's a six or caught for big message
        const isSix = result.runs === 6;
        const isCaught = result.isCaught;
        
        if (isSix) {
            showBigMessage('SIX! 🚀', 'six', 3000);
        } else if (isCaught) {
            showBigMessage('CAUGHT! 🤦', 'caught', 3000);
        }
        
        updateScore(result);
        game.balls++;
        updateDisplay();
        
        // Add delay for six or caught
        const delay = (isSix || isCaught) ? 5000 : 2000;
        
        if (checkGameOver()) {
            setTimeout(endGame, delay - 2000);
        } else {
            setTimeout(() => {
                game.isBallInProgress = false;
                drawScene();
                setTimeout(deliverBall, 2000);
            }, delay);
        }
    });
}

function animateBatsmanShot(shotType) {
    // Visual feedback for bat swing
    batsman.swinging = true;
    batsman.shotType = shotType;
    setTimeout(() => {
        batsman.swinging = false;
    }, 200);
}

function calculateShotResult(shotType, timing, ballType) {
    const timingDiff = Math.abs(timing - 50);
    
    // Timing zones
    const perfectTiming = timingDiff < 10;      // Perfect green zone
    const excellentTiming = timingDiff < 18;    // Excellent timing
    const goodTiming = timingDiff < 30;         // Good timing
    const okayTiming = timingDiff < 42;         // Okay timing
    // Poor timing = anything else
    
    let runs = 0;
    let isOut = false;
    let isBoundary = false;
    
    // Ball type affects difficulty slightly
    let difficultyMod = 1;
    if (ballType === 'yorker') difficultyMod = 1.2;
    if (ballType === 'bouncer') difficultyMod = 1.15;
    
    // Timing-based scoring (same for both offside and onside)
    if (perfectTiming) {
        // Perfect timing = guaranteed boundary
        runs = 6;
        isBoundary = true;
    } else if (excellentTiming) {
        // Excellent timing = mostly boundaries
        const rand = Math.random();
        if (rand < 0.7) {
            runs = 4;
            isBoundary = true;
        } else {
            runs = 6;
            isBoundary = true;
        }
    } else if (goodTiming) {
        // Good timing = some boundaries, some runs
        const rand = Math.random();
        if (rand < 0.25) {
            runs = 4;
            isBoundary = true;
        } else if (rand < 0.4) {
            runs = 3;
        } else if (rand < 0.6) {
            runs = 2;
        } else {
            runs = 1;
        }
    } else if (okayTiming) {
        // Okay timing = mostly singles/doubles
        const rand = Math.random();
        if (rand < 0.4) {
            runs = 1;
        } else if (rand < 0.7) {
            runs = 2;
        } else {
            runs = 0; // Dot ball
        }
    } else {
        // Poor timing = high risk of getting out
        isOut = Math.random() < (0.5 * difficultyMod);
        if (!isOut) {
            runs = 0; // Dot ball if not out
        }
    }
    
    return { 
        runs, 
        isOut, 
        isBoundary,
        timing: perfectTiming ? 'perfect' : excellentTiming ? 'excellent' : goodTiming ? 'good' : 'poor',
        timingQuality: timingDiff
    };
}

function animateShot(result, shotType, callback) {
    if (!ball) {
        callback();
        return;
    }
    
    // Special animation for SIX
    const isSix = result.runs === 6;
    const isCaught = result.isCaught;
    
    // Set ball trajectory based on shot side (going away from camera)
    if (result.isOut) {
        if (isCaught) {
            // Caught out - ball goes to a fielder
            const fielder = fielders[Math.floor(Math.random() * fielders.length)];
            ball.vx = (fielder.x - ball.x) * 0.08;
            ball.vy = -8; // Goes up first
            ball.vz = 3;
            ball.catchTarget = fielder;
        } else {
            // Caught or mishit
            ball.vx = (Math.random() - 0.5) * 4;
            ball.vy = -3;
            ball.vz = 2; // Slight forward movement
        }
    } else {
        let angleX;
        if (shotType === 'offside') {
            // Ball goes to the right
            angleX = Math.random() * 0.5 + 0.3;
        } else {
            // Ball goes to the left
            angleX = -(Math.random() * 0.5 + 0.3);
        }
        
        const power = result.runs * 2 + 4;
        
        if (isSix) {
            // Slower, higher trajectory for six
            ball.vx = Math.sin(angleX) * power * 0.7;
            ball.vy = -Math.cos(angleX) * power - 10; // Much higher
            ball.vz = power * 0.6; // Slower depth movement
        } else {
            ball.vx = Math.sin(angleX) * power;
            ball.vy = -Math.cos(angleX) * power - 5; // Upward and away
            ball.vz = power * 0.8; // Depth (away from camera)
        }
    }
    
    ball.rotation = 0;
    ball.depth = 1; // Start at batsman position
    ball.isDelivery = false; // Make sure it's not a delivery anymore
    
    let animationId = null;
    let frameCount = 0;
    
    const animate = () => {
        if (!ball) {
            if (animationId) {
                cancelAnimationFrame(animationId);
            }
            callback();
            return;
        }
        
        drawScene();
        
        frameCount++;
        
        ball.x += ball.vx;
        ball.y += ball.vy;
        
        // Slower gravity for six
        if (isSix) {
            ball.vy += 0.25; // Reduced gravity for lofted shot
        } else if (isCaught) {
            ball.vy += 0.35; // Moderate gravity for catch
        } else {
            ball.vy += 0.4; // Normal gravity
        }
        
        ball.depth += ball.vz * 0.1;
        ball.vz *= 0.98; // Slow down depth movement
        ball.rotation += isSix ? 0.15 : 0.3; // Slower rotation for six
        
        // Scale ball based on depth (further = smaller)
        const depthScale = Math.max(0.2, 1 / ball.depth);
        
        // Draw ball with trail for six
        if (isSix && frameCount % 3 === 0) {
            ctx.fillStyle = 'rgba(255, 100, 100, 0.3)';
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, 15 * depthScale, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Draw ball
        drawBall(ball.x, ball.y, depthScale, ball.rotation);
        
        // Check if caught
        if (isCaught && ball.catchTarget) {
            const distToFielder = Math.sqrt(
                Math.pow(ball.x - ball.catchTarget.x, 2) + 
                Math.pow(ball.y - ball.catchTarget.y, 2)
            );
            
            if (distToFielder < 20 && ball.vy > 0) {
                // Fielder caught it!
                animateFielderCatch(ball.catchTarget);
                ball = null;
                callback();
                return;
            }
        }
        
        // Check boundaries (ball goes off screen or too far)
        // Six takes longer to go out
        const maxDepth = isSix ? 20 : 15;
        if (ball.x > canvas.width + 50 || ball.x < -50 || ball.y < -50 || ball.y > canvas.height || ball.depth > maxDepth) {
            ball = null;
            callback();
        } else {
            animationId = requestAnimationFrame(animate);
        }
    };
    
    animate();
}

function animateFielderCatch(fielder) {
    // Fielder jumps animation
    let jumpFrames = 0;
    const originalY = fielder.y;
    
    const jump = () => {
        if (jumpFrames < 10) {
            fielder.y = originalY - Math.sin((jumpFrames / 10) * Math.PI) * 15;
            jumpFrames++;
            drawScene();
            requestAnimationFrame(jump);
        } else {
            fielder.y = originalY;
        }
    };
    
    jump();
}

function drawBall(x, y, scale, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    
    // Ball shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 12, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Ball
    const gradient = ctx.createRadialGradient(-4, -4, 2, 0, 0, 12);
    gradient.addColorStop(0, '#ff5555');
    gradient.addColorStop(1, '#cc0000');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Seam
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 8, Math.PI * 3 / 4, Math.PI * 5 / 4);
    ctx.stroke();
    
    ctx.restore();
}

function updateScore(result) {
    if (result.isOut) {
        game.wickets++;
        if (result.isCaught) {
            showResult('CAUGHT OUT! 🤦', '#ff4444');
        } else {
            showResult('OUT! 😱', '#ff4444');
        }
    } else {
        game.score += result.runs;
        if (result.runs === 6) showResult('SIX! 🎉🚀', '#44ff44');
        else if (result.runs === 4) showResult('FOUR! 🔥', '#ffaa44');
        else if (result.runs > 0) showResult(`${result.runs} Run${result.runs > 1 ? 's' : ''}! ✓`, '#ffffff');
        else showResult('Dot Ball •', '#aaaaaa');
    }
}

function showResult(message, color) {
    resultEl.textContent = message;
    resultEl.style.color = color;
    setTimeout(() => {
        if (!game.isGameOver) resultEl.textContent = '';
    }, 1800);
}

function showBigMessage(message, type, duration = 3000) {
    bigMessageEl.textContent = message;
    bigMessageEl.className = `big-message show ${type}`;
    
    setTimeout(() => {
        bigMessageEl.className = 'big-message';
    }, duration);
}

function updateDisplay() {
    scoreEl.textContent = game.score;
    ballsEl.textContent = `${game.balls}/${game.maxBalls}`;
    wicketsEl.textContent = `${game.wickets}/${game.maxWickets}`;
}

function checkGameOver() {
    return game.balls >= game.maxBalls || game.wickets >= game.maxWickets;
}

function endGame() {
    game.isGameOver = true;
    disableButtons();
    
    let message, bigMsg, msgType;
    
    if (game.wickets >= game.maxWickets) {
        // Player got out
        message = `GAME OVER! You scored ${game.score} run${game.score !== 1 ? 's' : ''} 💀`;
        bigMsg = 'GAME OVER';
        msgType = 'caught';
    } else {
        // Player survived all 6 balls
        message = `SURVIVED! Final Score: ${game.score} run${game.score !== 1 ? 's' : ''} 🎉`;
        bigMsg = `${game.score} RUNS!`;
        msgType = 'six';
    }
    
    showResult(message, '#ffd700');
    showBigMessage(bigMsg, msgType, 5000);
    
    setTimeout(() => {
        restartBtn.style.display = 'block';
    }, 3000);
}

function resetGame() {
    game.score = 0;
    game.balls = 0;
    game.wickets = 0;
    game.isGameOver = false;
    game.isBallInProgress = false;
    game.ballComing = false;
    ball = null;
    ballTrail = [];
    
    initFielders(); // Reset fielder positions
    
    updateDisplay();
    resultEl.textContent = '';
    restartBtn.style.display = 'none';
    disableButtons();
    drawScene();
    setTimeout(deliverBall, 1500);
}

function disableButtons() {
    shotButtons.forEach(btn => btn.disabled = true);
}

function enableButtons() {
    shotButtons.forEach(btn => btn.disabled = false);
}

function drawScene(hideStumps = false) {
    // Sky gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.3);
    skyGradient.addColorStop(0, '#87CEEB');
    skyGradient.addColorStop(1, '#B0E0E6');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.3);
    
    // Crowd in stadium
    crowd.forEach(person => {
        ctx.fillStyle = person.color;
        ctx.beginPath();
        ctx.arc(person.x, person.y, person.size, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Stadium stands (perspective)
    ctx.fillStyle = 'rgba(80, 80, 80, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(canvas.width, 60);
    ctx.lineTo(canvas.width, 140);
    ctx.lineTo(0, 140);
    ctx.fill();
    
    // Grass field with perspective
    const grassGradient = ctx.createLinearGradient(0, canvas.height * 0.3, 0, canvas.height);
    grassGradient.addColorStop(0, '#5a8c3f');
    grassGradient.addColorStop(0.5, '#4a7c2f');
    grassGradient.addColorStop(1, '#3a6b1f');
    ctx.fillStyle = grassGradient;
    ctx.fillRect(0, canvas.height * 0.3, canvas.width, canvas.height * 0.7);
    
    // Outer boundary (rope) - ellipse for perspective
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, 380, canvas.width * 0.48, 300, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    // Boundary rope posts
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const x = canvas.width / 2 + Math.cos(angle) * canvas.width * 0.48;
        const y = 380 + Math.sin(angle) * 300;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Inner circle (30-yard circle) - dashed
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([15, 15]);
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, 380, canvas.width * 0.28, 180, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Pitch (vertical perspective)
    const pitchGradient = ctx.createLinearGradient(0, 200, 0, canvas.height - 100);
    pitchGradient.addColorStop(0, '#c9b88a');
    pitchGradient.addColorStop(0.5, '#d4c5a0');
    pitchGradient.addColorStop(1, '#e0d5b7');
    ctx.fillStyle = pitchGradient;
    
    // Pitch shape (trapezoid for perspective)
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 80, 200);
    ctx.lineTo(canvas.width / 2 + 80, 200);
    ctx.lineTo(canvas.width / 2 + 130, canvas.height - 100);
    ctx.lineTo(canvas.width / 2 - 130, canvas.height - 100);
    ctx.closePath();
    ctx.fill();
    
    // Pitch wear and tear (static marks)
    ctx.fillStyle = 'rgba(139, 115, 85, 0.3)';
    pitchMarks.forEach(mark => {
        ctx.beginPath();
        ctx.ellipse(mark.x, mark.y, mark.width, mark.height, mark.rotation, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Pitch markings
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    
    // Bowling crease (far)
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 70, 220);
    ctx.lineTo(canvas.width / 2 + 70, 220);
    ctx.stroke();
    
    // Return crease (far)
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 70, 220);
    ctx.lineTo(canvas.width / 2 - 70, 245);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 + 70, 220);
    ctx.lineTo(canvas.width / 2 + 70, 245);
    ctx.stroke();
    
    // Batting crease (near)
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 120, canvas.height - 120);
    ctx.lineTo(canvas.width / 2 + 120, canvas.height - 120);
    ctx.stroke();
    
    // Return crease (near)
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 120, canvas.height - 120);
    ctx.lineTo(canvas.width / 2 - 120, canvas.height - 95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 + 120, canvas.height - 120);
    ctx.lineTo(canvas.width / 2 + 120, canvas.height - 95);
    ctx.stroke();
    
    // Draw fielders
    drawFielders();
    
    // Draw stumps at batting end
    if (!hideStumps) {
        drawStumps(stumps.x, stumps.y);
    }
    
    // Draw bowler (far away, smaller)
    drawBowler();
    
    // Draw batsman (close, larger) - only show bat/hands
    drawBatsmanPOV();
}

function drawFielders() {
    fielders.forEach(fielder => {
        ctx.save();
        
        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(fielder.x, fielder.y + 12, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Body
        ctx.fillStyle = '#0066cc';
        ctx.fillRect(fielder.x - 6, fielder.y - 10, 12, 18);
        
        // Head
        ctx.fillStyle = '#ffcc99';
        ctx.beginPath();
        ctx.arc(fielder.x, fielder.y - 14, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Cap
        ctx.fillStyle = '#0066cc';
        ctx.beginPath();
        ctx.arc(fielder.x, fielder.y - 16, 6, Math.PI, 0);
        ctx.fill();
        
        // Legs
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fielder.x - 5, fielder.y + 8, 4, 8);
        ctx.fillRect(fielder.x + 1, fielder.y + 8, 4, 8);
        
        ctx.restore();
    });
}

function drawStumps(x, y) {
    // Stumps (from behind view)
    ctx.fillStyle = '#8b4513';
    for (let i = 0; i < 3; i++) {
        ctx.fillRect(x + i * 15, y, 6, 60);
    }
    
    // Bails
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, y - 4, 48, 4);
}

function drawBowler() {
    ctx.save();
    
    const scale = 0.6; // Smaller because far away
    
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(bowler.x, bowler.y + 50 * scale, 15 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Legs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bowler.x - 10 * scale, bowler.y + 10 * scale, 8 * scale, 25 * scale);
    ctx.fillRect(bowler.x + 2 * scale, bowler.y + 10 * scale, 8 * scale, 25 * scale);
    
    // Body
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(bowler.x - 12 * scale, bowler.y - 20 * scale, 24 * scale, 30 * scale);
    
    // Head
    ctx.fillStyle = '#ffcc99';
    ctx.beginPath();
    ctx.arc(bowler.x, bowler.y - 28 * scale, 12 * scale, 0, Math.PI * 2);
    ctx.fill();
    
    // Bowling arm
    ctx.strokeStyle = '#cc0000';
    ctx.lineWidth = 6 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bowler.x, bowler.y - 15 * scale);
    const armX = bowler.x + Math.cos(bowler.armAngle) * 25 * scale;
    const armY = bowler.y - 15 * scale + Math.sin(bowler.armAngle) * 25 * scale;
    ctx.lineTo(armX, armY);
    ctx.stroke();
    
    ctx.restore();
}

function drawBatsmanPOV() {
    // Draw bat from behind batsman POV (bottom of screen)
    ctx.save();
    
    const batX = batsman.x - 80;
    const batY = canvas.height - 60;
    
    // Bat angle based on swing
    let batAngle = -Math.PI / 8;
    if (batsman.swinging) {
        if (batsman.shotType === 'offside') {
            batAngle = Math.PI / 6;
        } else {
            batAngle = -Math.PI / 3;
        }
    }
    
    ctx.translate(batX, batY);
    ctx.rotate(batAngle);
    
    // Bat handle
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(-8, -80, 16, 40);
    
    // Bat blade
    const batGradient = ctx.createLinearGradient(-15, -40, 15, 0);
    batGradient.addColorStop(0, '#e0c9a0');
    batGradient.addColorStop(1, '#d4a574');
    ctx.fillStyle = batGradient;
    ctx.fillRect(-15, -40, 30, 40);
    
    // Bat details
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -20);
    ctx.lineTo(15, -20);
    ctx.stroke();
    
    // Glove holding bat
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -70, 12, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
    
    // Pad visible at bottom
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(batsman.x - 40, canvas.height - 40, 30, 40);
    ctx.fillRect(batsman.x + 10, canvas.height - 40, 30, 40);
}

// Start the game
init();

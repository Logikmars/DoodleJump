import React, { useEffect, useRef, useState } from 'react';
import '../styles/Game.scss';
import gameStore from '../stores/gameStore';
import tgUserStore from '../stores/tgUserStore';

type Platform = {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'normal' | 'moving' | 'breakable';
  vx: number;
  broken: boolean;
};

const DEFAULT_GAME_WIDTH = 360;
const DEFAULT_GAME_HEIGHT = 560;
const PLAYER_WIDTH = 72;
const PLAYER_HEIGHT = 72;
const PLATFORM_WIDTH = 72;
const PLATFORM_HEIGHT = 16;
const INITIAL_PLATFORM_COUNT = 8;
const MIN_PLATFORM_COUNT = 5;
const BASE_GRAVITY = 0.20;
const BASE_JUMP_FORCE = -7.2;
const BASE_HORIZONTAL_SPEED = 3.2;
const MIN_VERTICAL_GAP = 52;
const MAX_VERTICAL_GAP = 95;
const MIN_HORIZONTAL_STEP = 18;
const BASE_MOVING_PLATFORM_CHANCE = 0.08;
const BASE_BREAKABLE_PLATFORM_CHANCE = 0.05;
const SPAWN_MIN_Y = -140;
const SPAWN_MAX_Y_OFFSET = 70;
const SPAWN_TRIGGER_RATIO = 0.55;
const DESPAWN_TOP_Y = -220;
const TOP_COVERAGE_TARGET_Y = -20;
const IDLE_TIMEOUT_MS = 20000;
const IDLE_DISTANCE_THRESHOLD = 14;
const SCORE_STALE_TIMEOUT_MS = 15000;

const Game: React.FC = () => {
    const [worldSize, setWorldSize] = useState({
      width: typeof window !== 'undefined' ? window.innerWidth : DEFAULT_GAME_WIDTH,
      height: typeof window !== 'undefined' ? window.innerHeight : DEFAULT_GAME_HEIGHT
    });
    const worldWidthRef = useRef(worldSize.width);
    const worldHeightRef = useRef(worldSize.height);
    const [isRunning, setIsRunning] = useState(false);
    const [playerX, setPlayerX] = useState(worldSize.width / 2 - PLAYER_WIDTH / 2);
    const [playerY, setPlayerY] = useState(worldSize.height - 120);
    // const [platformSkin, setPlatformSkin] = useState<string | null>(null);
    const [playerFacing, setPlayerFacing] = useState<'left' | 'right'>('right');

    const velocityYRef = useRef(0);
    const moveLeftRef = useRef(false);
    const moveRightRef = useRef(false);
    const animationRef = useRef<number | null>(null);
    const scoreRef = useRef(0);
    const platformsRef = useRef<Platform[]>([]);
    const nextPlatformId = useRef(1);
    const playerXRef = useRef(playerX);
    const playerYRef = useRef(playerY);
    const idleStartedAtRef = useRef<number>(Date.now());
    const lastActiveXRef = useRef(playerX);
    const lastActiveYRef = useRef(playerY);
    const lastScoreUpdateAtRef = useRef<number>(Date.now());
    const lastScoreValueRef = useRef(0);
    const gameStartedAtRef = useRef<number>(Date.now());
    const staleScoreDetectedRef = useRef(false);
    const sessionFinishSentRef = useRef(false);
    const wasRunningRef = useRef(false);

    const [platforms, setPlatforms] = useState<Platform[]>([]);

    const updateTouchDirection = (clientX: number) => {
      const middleX = worldWidthRef.current / 2;
      moveLeftRef.current = clientX < middleX;
      moveRightRef.current = clientX >= middleX;
      setPlayerFacing(clientX < middleX ? 'left' : 'right');
    };

    const createPlatform = (
      x: number,
      y: number,
      options?: Partial<Pick<Platform, 'kind' | 'vx' | 'broken'>>
    ): Platform => ({
      id: nextPlatformId.current++,
      x,
      y,
      width: PLATFORM_WIDTH,
      height: PLATFORM_HEIGHT,
      kind: options?.kind ?? 'normal',
      vx: options?.vx ?? 0,
      broken: options?.broken ?? false
    });

    const getRandomX = () => Math.random() * (worldWidthRef.current - PLATFORM_WIDTH);

    const doesOverlapNearby = (x: number, y: number, existing: Platform[]) => {
      return existing.some((platform) => {
        const closeVertically = Math.abs(platform.y - y) < PLATFORM_HEIGHT + 10;
        const overlapHorizontally =
          x < platform.x + platform.width - 8 && x + PLATFORM_WIDTH > platform.x + 8;
        return closeVertically && overlapHorizontally;
      });
    };

    const createReachablePlatform = (
      anchor: Platform,
      existing: Platform[],
      gapMin: number,
      gapMax: number,
      maxHorizontalStep: number,
      scoreValue: number
    ): Platform => {
      const rawTargetY = anchor.y - (gapMin + Math.random() * (gapMax - gapMin));
      const spawnMaxY = worldHeightRef.current - SPAWN_MAX_Y_OFFSET;
      const targetY = Math.max(SPAWN_MIN_Y, Math.min(rawTargetY, spawnMaxY));
      const movingChance = Math.min(BASE_MOVING_PLATFORM_CHANCE + scoreValue / 9000, 0.5);
      const breakableChance = Math.min(BASE_BREAKABLE_PLATFORM_CHANCE + scoreValue / 12000, 0.35);
      let kind: Platform['kind'] = 'normal';
      const kindRoll = Math.random();
      if (kindRoll < breakableChance) {
        kind = 'breakable';
      } else if (kindRoll < breakableChance + movingChance) {
        kind = 'moving';
      }
      const movingSpeed = 0.8 + Math.min(scoreValue / 7000, 1.1);
      const vx = kind === 'moving' ? (Math.random() < 0.5 ? -movingSpeed : movingSpeed) : 0;

      for (let attempt = 0; attempt < 20; attempt += 1) {
        const randomBias = Math.random();
        const candidateX = randomBias < 0.5
          ? getRandomX()
          : Math.max(
              0,
              Math.min(
                anchor.x +
                (Math.random() < 0.5 ? -1 : 1) *
                  (MIN_HORIZONTAL_STEP + Math.random() * (maxHorizontalStep - MIN_HORIZONTAL_STEP)),
                worldWidthRef.current - PLATFORM_WIDTH
              )
            );

        const anchorCenterX = anchor.x + anchor.width / 2;
        const candidateCenterX = candidateX + PLATFORM_WIDTH / 2;
        const isReachable = Math.abs(anchorCenterX - candidateCenterX) <= maxHorizontalStep + 24;

        if (isReachable && !doesOverlapNearby(candidateX, targetY, existing)) {
          return createPlatform(candidateX, targetY, { kind, vx });
        }
      }

      for (let attempt = 0; attempt < 20; attempt += 1) {
        const candidateX = getRandomX();
        if (!doesOverlapNearby(candidateX, targetY, existing)) {
          return createPlatform(candidateX, targetY, { kind, vx });
        }
      }

      return createPlatform(getRandomX(), targetY, { kind, vx });
    };

    const getTargetPlatformCount = (scoreValue: number) => {
      const progress = Math.min(scoreValue / 7000, 1);
      return Math.round(
        INITIAL_PLATFORM_COUNT - (INITIAL_PLATFORM_COUNT - MIN_PLATFORM_COUNT) * progress
      );
    };

    const rebuildPlatformPool = (
      sourcePlatforms: Platform[],
      heightProgress: number,
      scoreValue: number
    ) => {
      const visiblePlatforms = sourcePlatforms.filter(
        (platform) =>
          platform.y <= worldHeightRef.current + PLATFORM_HEIGHT &&
          platform.y >= DESPAWN_TOP_Y
      );
      const maxHorizontalStep = 110 + Math.min(heightProgress * 35, 40);
      const maxVerticalGap = MAX_VERTICAL_GAP + Math.min(heightProgress * 18, 22);
      const targetCount = getTargetPlatformCount(scoreValue);
      const respawnedPlatforms = [...visiblePlatforms];
      let spawnAnchor = respawnedPlatforms[0] ?? null;

      if (respawnedPlatforms.length === 0) {
        const fallback = createPlatform(getRandomX(), worldHeightRef.current * 0.6, { kind: 'normal' });
        respawnedPlatforms.push(fallback);
        spawnAnchor = fallback;
      } else {
        const sortedByHeight = [...respawnedPlatforms].sort((a, b) => a.y - b.y);
        spawnAnchor = sortedByHeight[Math.floor(Math.random() * Math.min(sortedByHeight.length, 3))];
      }

      while (respawnedPlatforms.length < targetCount) {
        if (!spawnAnchor) {
          spawnAnchor = respawnedPlatforms[0];
        }
        const replacement = createReachablePlatform(
          spawnAnchor,
          respawnedPlatforms,
          MIN_VERTICAL_GAP,
          maxVerticalGap,
          maxHorizontalStep,
          scoreValue
        );
        respawnedPlatforms.push(replacement);
        const sortedByHeight = [...respawnedPlatforms].sort((a, b) => a.y - b.y);
        spawnAnchor = sortedByHeight[Math.floor(Math.random() * Math.min(sortedByHeight.length, 4))];
      }

      let topMost = respawnedPlatforms.reduce((top, current) => (current.y < top.y ? current : top));
      let guard = 0;
      while (topMost.y > TOP_COVERAGE_TARGET_Y && guard < 6) {
        const topReplacement = createReachablePlatform(
          topMost,
          respawnedPlatforms,
          MIN_VERTICAL_GAP,
          maxVerticalGap,
          maxHorizontalStep,
          scoreValue
        );
        respawnedPlatforms.push(topReplacement);
        if (topReplacement.y < topMost.y) {
          topMost = topReplacement;
        }
        guard += 1;
      }

      return respawnedPlatforms;
    };

    const resetGame = () => {
      const initialPlatforms: Platform[] = [];
      const gameWidth = worldWidthRef.current;
      const gameHeight = worldHeightRef.current;
      const startX = gameWidth / 2 - PLAYER_WIDTH / 2;
      const firstPlatformY = gameHeight - 40;
      const startY = firstPlatformY - PLAYER_HEIGHT;

      const firstPlatform = createPlatform(
        Math.max(
          0,
          Math.min(startX + PLAYER_WIDTH / 2 - PLATFORM_WIDTH / 2, gameWidth - PLATFORM_WIDTH)
        ),
        firstPlatformY,
        { kind: 'normal', vx: 0 }
      );
      initialPlatforms.push(firstPlatform);

      let anchor = firstPlatform;
      for (let i = 1; i < INITIAL_PLATFORM_COUNT; i += 1) {
        const generated = createReachablePlatform(
          anchor,
          initialPlatforms,
          MIN_VERTICAL_GAP,
          MAX_VERTICAL_GAP,
          110,
          0
        );
        initialPlatforms.push(generated);
        anchor = generated;
      }

      platformsRef.current = initialPlatforms;
      scoreRef.current = 0;
      velocityYRef.current = -4.5;
      playerXRef.current = startX;
      playerYRef.current = startY;
      idleStartedAtRef.current = Date.now();
      lastActiveXRef.current = startX;
      lastActiveYRef.current = startY;
      lastScoreUpdateAtRef.current = Date.now();
      lastScoreValueRef.current = 0;
      gameStartedAtRef.current = Date.now();
      staleScoreDetectedRef.current = false;
      sessionFinishSentRef.current = false;
      setPlayerFacing('right');
      
      gameStore.setScore(0);
      setPlayerX(startX);
      setPlayerY(startY);
      setPlatforms(initialPlatforms);
      setIsRunning(true);
      void gameStore.startGameSession({
        telegramId: tgUserStore.user?.id,
        username: tgUserStore.user?.username,
        firstName: tgUserStore.user?.first_name
      });
    };

    useEffect(() => {
      resetGame();
    }, []);

    useEffect(() => {
      const onResize = () => {
        const nextSize = {
          width: window.innerWidth,
          height: window.innerHeight
        };
        worldWidthRef.current = nextSize.width;
        worldHeightRef.current = nextSize.height;
        setWorldSize(nextSize);
      };

      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
      playerXRef.current = playerX;
      playerYRef.current = playerY;
    }, [playerX, playerY]);

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
          moveLeftRef.current = true;
          setPlayerFacing('left');
        }
        if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
          moveRightRef.current = true;
          setPlayerFacing('right');
        }
        if (event.key === 'r') {
          resetGame();
        }
      };

      const onKeyUp = (event: KeyboardEvent) => {
        if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
          moveLeftRef.current = false;
        }
        if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
          moveRightRef.current = false;
        }
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }, []);

    useEffect(() => {
      if (!isRunning) {
        return;
      }

      const tick = () => {
        let nextX = playerXRef.current;
        let nextY = playerYRef.current;
        let nextVelocityY = velocityYRef.current;
        const heightProgress = Math.min(scoreRef.current / 3500, 1.35);
        const speedBoost = 1 + heightProgress;
        const gravity = BASE_GRAVITY * (1 + heightProgress * 0.55);
        const jumpForce = BASE_JUMP_FORCE * (1 + heightProgress * 0.35);
        const horizontalSpeed = BASE_HORIZONTAL_SPEED * speedBoost;

        if (moveLeftRef.current) {
          nextX -= horizontalSpeed;
        }
        if (moveRightRef.current) {
          nextX += horizontalSpeed;
        }
        if (moveLeftRef.current && !moveRightRef.current && playerFacing !== 'left') {
          setPlayerFacing('left');
        } else if (moveRightRef.current && !moveLeftRef.current && playerFacing !== 'right') {
          setPlayerFacing('right');
        }

        const gameWidth = worldWidthRef.current;
        const gameHeight = worldHeightRef.current;

        if (nextX + PLAYER_WIDTH < 0) {
          nextX = gameWidth;
        } else if (nextX > gameWidth) {
          nextX = -PLAYER_WIDTH;
        }

        const movedPlatforms = platformsRef.current.map((platform) => {
          if (platform.kind !== 'moving' || platform.broken) {
            return platform;
          }

          let movedX = platform.x + platform.vx;
          let nextVx = platform.vx;
          if (movedX <= 0) {
            movedX = 0;
            nextVx = Math.abs(platform.vx);
          } else if (movedX >= gameWidth - platform.width) {
            movedX = gameWidth - platform.width;
            nextVx = -Math.abs(platform.vx);
          }
          return { ...platform, x: movedX, vx: nextVx };
        });

        platformsRef.current = movedPlatforms;

        nextVelocityY += gravity;
        const previousY = nextY;
        nextY += nextVelocityY;

        let brokenPlatformId: number | null = null;
        if (nextVelocityY > 0) {
          for (const platform of platformsRef.current) {
            if (platform.broken) {
              continue;
            }
            const hitsPlatformTop =
              previousY + PLAYER_HEIGHT <= platform.y &&
              nextY + PLAYER_HEIGHT >= platform.y;
            const overlapsHorizontally =
              nextX + PLAYER_WIDTH > platform.x &&
              nextX < platform.x + platform.width;

            if (hitsPlatformTop && overlapsHorizontally) {
              nextVelocityY = jumpForce;
              nextY = platform.y - PLAYER_HEIGHT;
              if (platform.kind === 'breakable') {
                brokenPlatformId = platform.id;
              }
              break;
            }
          }
        }

        if (brokenPlatformId !== null) {
          platformsRef.current = platformsRef.current.filter((platform) => platform.id !== brokenPlatformId);
        }

        const cameraTriggerY = gameHeight * SPAWN_TRIGGER_RATIO;
        if (nextY < cameraTriggerY) {
          const shift = cameraTriggerY - nextY;
          nextY = cameraTriggerY;

          const updatedPlatforms = platformsRef.current.map((platform) => ({
            ...platform,
            y: platform.y + shift
          }));
          const respawnedPlatforms = rebuildPlatformPool(
            updatedPlatforms,
            heightProgress,
            scoreRef.current
          );

          platformsRef.current = respawnedPlatforms;
          setPlatforms(respawnedPlatforms);

          scoreRef.current += Math.floor(shift);
          gameStore.setScore(scoreRef.current);
        } else {
          const respawnedPlatforms = rebuildPlatformPool(
            platformsRef.current,
            heightProgress,
            scoreRef.current
          );
          platformsRef.current = respawnedPlatforms;
          setPlatforms(respawnedPlatforms);
        }

        if (nextY > gameHeight + 40) {
          setIsRunning(false);
        }

        const dxFromLastActive = nextX - lastActiveXRef.current;
        const dyFromLastActive = nextY - lastActiveYRef.current;
        const movedDistance = Math.hypot(dxFromLastActive, dyFromLastActive);

        if (movedDistance >= IDLE_DISTANCE_THRESHOLD) {
          idleStartedAtRef.current = Date.now();
          lastActiveXRef.current = nextX;
          lastActiveYRef.current = nextY;
        } else if (Date.now() - idleStartedAtRef.current > IDLE_TIMEOUT_MS) {
          setIsRunning(false);
        }

        if (scoreRef.current !== lastScoreValueRef.current) {
          lastScoreValueRef.current = scoreRef.current;
          lastScoreUpdateAtRef.current = Date.now();
        } else if (Date.now() - lastScoreUpdateAtRef.current > SCORE_STALE_TIMEOUT_MS) {
          staleScoreDetectedRef.current = true;
          setIsRunning(false);
        }

        velocityYRef.current = nextVelocityY;
        playerXRef.current = nextX;
        playerYRef.current = nextY;
        setPlayerX(nextX);
        setPlayerY(nextY);

        animationRef.current = requestAnimationFrame(tick);
      };

      animationRef.current = requestAnimationFrame(tick);

      return () => {
        if (animationRef.current !== null) {
          cancelAnimationFrame(animationRef.current);
        }
      };
    }, [isRunning]);

    useEffect(() => {
      if (isRunning) {
        wasRunningRef.current = true;
        return;
      }

      if (!wasRunningRef.current || sessionFinishSentRef.current) {
        return;
      }

      const durationMs = Math.max(0, Date.now() - gameStartedAtRef.current);
      sessionFinishSentRef.current = true;

      void gameStore.finishGameSession({
        score: scoreRef.current,
        durationMs,
        maxHeight: scoreRef.current,
        staleScoreDetected: staleScoreDetectedRef.current
      });
    }, [isRunning]);

    // const platformStyle = useMemo<React.CSSProperties>(() => {
    //   if (!platformSkin) {
    //     return {};
    //   }

    //   return {
    //     backgroundImage: `url(${platformSkin})`,
    //     backgroundSize: 'cover',
    //     backgroundPosition: 'center',
    //     backgroundRepeat: 'no-repeat'
    //   };
    // }, [platformSkin]);

    // useEffect(() => {
    //   return () => {
    //     if (platformSkin) {
    //       URL.revokeObjectURL(platformSkin);
    //     }
    //   };
    // }, [platformSkin]);

    const onTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
      const touch = event.touches[0];
      if (!touch) {
        return;
      }
      updateTouchDirection(touch.clientX);
    };

    const onTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
      const touch = event.touches[0];
      if (!touch) {
        return;
      }
      updateTouchDirection(touch.clientX);
    };

    const onTouchEnd = () => {
      moveLeftRef.current = false;
      moveRightRef.current = false;
    };

    return (
        <div className='game page'>
            <div
              className='game__world'
              style={{ width: worldSize.width, height: worldSize.height }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              onTouchCancel={onTouchEnd}
            >
              {platforms.map((platform) => (
                <div
                  key={platform.id}
                  className={`game__platform game__platform--${platform.kind}`}
                  style={{
                    left: platform.x,
                    top: platform.y,
                    width: platform.width,
                    height: platform.height
                  }}
                />
              ))}

              <div
                className={`game__player ${
                  playerFacing === 'left' ? 'game__player--facing-left' : 'game__player--facing-right'
                }`}
                style={{
                  left: playerX,
                  top: playerY
                }}
              />
            </div>
        </div>
    )
};
export default Game
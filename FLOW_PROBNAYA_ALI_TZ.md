# Google Flow — Новый проект «пробная Али» (опционально для Veo 3)

> Этот файл подготовлен на случай, если вы захотите дополнительно сгенерировать видео-версию заставки в **Google Flow** в новом отдельном проекте **«пробная Али»** (не трогая старые проекты в Flow).  
> Сама веб-версия `Apps/probnaya-ali/index.html` уже полностью работает прямо сейчас с живой 60fps-анимацией ракеты, огня и плавного вытягивания космоса!

## Название нового проекта в Google Flow
`пробная Али`

## Ключевые кадры (уже лежат в `Apps/probnaya-ali/assets/scenes/`)
1. **Start Frame (Небо с облаками + верхний градиент в космос):**  
   `assets/scenes/sky-intro-desktop.jpg`
2. **Mid Reference 1 (Ракета с 4 героями подлетает боком и машет):**  
   `assets/scenes/ref-rocket-sky.jpg`
3. **Mid Reference 2 (Ракета уходит вверх с огнём в космос):**  
   `assets/scenes/ref-rocket-space.jpg`
4. **End Frame (Чистый космический фон сайта):**  
   `assets/scenes/space-bg-desktop.jpg` (16:9) / `assets/scenes/space-bg-mobile.jpg` (9:16)

## Промпт для Veo 3 (Frames to Video, 6 секунд)
```text
Pixar 3D animated opening sequence, bright joyful children's film lighting, zero text, zero logos.
0.0s–0.8s: Camera gazes at a bright daytime blue sky framed by sunlit fluffy white clouds at the bottom, smoothly transitioning at the top edge into deep royal-indigo starry space.
0.8s–2.4s: From far in the distance, four cute Pixar-style 3D heroes (white-lavender robot Robbie, green alien Spark, gold-navy robot Astra, spiky-haired boy Quant with aviator goggles) fly forward together in an open-cockpit glossy white-and-red retro star rocket.
2.4s–3.6s: The rocket sweeps sideways across the center of the frame as all four heroes smile warmly and wave directly at the viewer.
3.6s–5.8s: The rocket smoothly pitches nose-up vertically and ignites a bright roaring golden-orange thruster flame underneath, blasting straight up into deep space. Immediately trailing right behind the rocket's glowing fire exhaust, deep purple-indigo starry cosmos with glowing nebulae, a purple cratered moon top-right, a small planet top-left, and Earth's glowing horizon pulls smoothly upward with a soft feathered gradient, replacing the entire daytime sky until the whole frame becomes clean deep cosmic space ready for UI overlay.
```

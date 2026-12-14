# Una aventura llamada nosotros

Prototipo de una página romántica, adaptable a celular y lista para alojarse como sitio estático en GitHub Pages. No necesita servidor, cuenta ni base de datos. El avance se guarda en el navegador del teléfono.

Los textos del juego están escritos desde la perspectiva de ella: “yo” es la protagonista y a su novio se le menciona como “él”.

## Abrir el proyecto

Abre `index.html` en un navegador o publica el contenido de esta carpeta como raíz de un repositorio de GitHub Pages. Después de publicar la página, el enlace se puede convertir en un código QR para imprimirlo o compartirlo.

## Personalizar antes de compartir el QR

Edita `game-data.js`:

- `title` y `subtitle`: título y frase de bienvenida.
- `clues`: las cuatro pistas reales, en orden.
- `treasureOptions`: las posibles ubicaciones de la pregunta final.
- `treasureLocationAnswer`: debe coincidir exactamente con una opción.
- `finalCode`: la llave está configurada como `Te Amo Mucho`.
- `finalLetter`: tu mensaje de cierre.
- `levels`: texto y preguntas de cada capítulo. Cada opción correcta usa el índice indicado por `answer` (empieza en 0).

Las cuatro respuestas correctas del capítulo 4 ya están configuradas. Los índices de `answer` empiezan en 0.

Las pistas y respuestas de una página estática están dentro de los archivos que descarga el navegador. Funcionan bien para una búsqueda romántica, pero no son códigos secretos para proteger información importante. Evita poner una dirección u otro dato que no quieras que aparezca en el código de la página.

## Fotos y video

Coloca tus archivos dentro de `media/` y actualiza las rutas en `game-data.js`:

- `memoryPhoto`: fotografía opcional que aparece al desbloquear un recuerdo.
- `finalVideo`: video que se muestra después de introducir la palabra del regalo. El archivo debe ser MP4 (H.264 funciona en la mayoría de los celulares).

El juego usa `avatar-elegido.png`, la ilustración que seleccionaste. Aparece en la bienvenida y los diálogos; en el minijuego de plataformas se recorta la misma imagen para representar al personaje. `avatar.svg` queda como boceto anterior y ya no se carga en la aplicación. Para cambiar el avatar después, reemplaza `avatar-elegido.png` conservando ese nombre.

## El juego

1. Memorama sobre el inicio de la relación.
2. Búsqueda de objetos de la primera cita.
3. Plataformas con controles táctiles, corazones y la conversación de la gasolina.
4. Un minijuego para ordenar una frase, distinto al de plataformas.
5. Preguntas después de cada minijuego, cuatro pistas acumuladas, elección de escondite y desbloqueo del video con una palabra.

Si quieres volver a jugar desde cero en el mismo teléfono, borra los datos del sitio en el navegador. El progreso se guarda localmente y no se sincroniza entre dispositivos.

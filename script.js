/* =========================================================
   Guía 4: Funciones en programación con Python
   ---------------------------------------------------------
   Contenido de este archivo:
   1. Utilidades
   2. Estado y almacenamiento (localStorage)
   3. Resaltado de sintaxis y bloques de código con botón Copiar
   4. Datos de los ejercicios
   5. Datos de la evaluación final
   6. Navegación entre secciones
   7. Progreso (lectura y avance general)
   8. Ejercicios interactivos
   9. Evaluación final
   10. Demo de la variable (Tema 3)
   11. Inicio
   ========================================================= */
(function () {
  'use strict';

  /* =======================================================
     1. UTILIDADES
     ======================================================= */
  const $ = (selector, root) => (root || document).querySelector(selector);

  // Crea un elemento con clase y texto opcionales
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Escapa caracteres especiales de HTML
  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Texto con `código` en línea convertido a <code>
  function fmt(text) {
    return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  /* =======================================================
     2. ESTADO Y ALMACENAMIENTO
     ======================================================= */
  const STORAGE_KEY = 'funciones_python_v1';

  function defaultState() {
    return { topics: {}, exercises: {}, quiz: null, current: 0 };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* Si el navegador bloquea el almacenamiento, la guía sigue funcionando sin guardar. */
    }
  }

  /* =======================================================
     3. RESALTADO DE SINTAXIS Y BLOQUES DE CÓDIGO
     ======================================================= */
  // Cada regla: clase CSS + patrón (sin grupos de captura internos)
  const RULES = {
    psc: [
      { cls: 'comment', src: '\\/\\/[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:Algoritmo|FinAlgoritmo|Definir|Como|Escribir|Leer|Si|Entonces|SiNo|FinSi|Segun|Hacer|De Otro Modo|FinSegun|Mientras|FinMientras|Repetir|Hasta Que|Hasta|Para|Con Paso|FinPara|Y|O|No)\\b' },
      { cls: 'type', src: '\\b(?:Entero|Real|Cadena|Logico)\\b' },
      { cls: 'lit', src: '\\b(?:Verdadero|Falso)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '<-|<>|<=|>=|[=<>]|[+\\-*\\/%^]' }
    ],
    py: [
      { cls: 'comment', src: '#[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:if|elif|else|while|for|in|match|case|break|and|or|not|class|def|None|return|global)\\b' },
      { cls: 'lit', src: '\\b(?:True|False)\\b' },
      { cls: 'func', src: '\\b(?:print|input|range|int|float|str|bool|len|type|id|abs|round|pow|max|min|sum|sorted|reversed|enumerate|isinstance|help)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '==|!=|<=|>=|\\*\\*|[+\\-*\\/%=<>]' }
    ]
  };

  // Un solo patrón por lenguaje (PSeInt no distingue mayúsculas; Python sí)
  const REGEXES = {};
  Object.keys(RULES).forEach(function (lang) {
    const source = RULES[lang].map(function (r) { return '(' + r.src + ')'; }).join('|');
    REGEXES[lang] = { source: source, flags: lang === 'psc' ? 'gi' : 'g' };
  });

  // Devuelve el código ya resaltado (HTML seguro)
  function highlight(code, lang) {
    if (!REGEXES[lang]) return esc(code);
    const rules = RULES[lang];
    const re = new RegExp(REGEXES[lang].source, REGEXES[lang].flags);
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      let cls = null;
      for (let g = 1; g <= rules.length; g++) {
        if (m[g] !== undefined) { cls = rules[g - 1].cls; break; }
      }
      out += '<span class="tok-' + cls + '">' + esc(m[0]) + '</span>';
      last = re.lastIndex;
      if (m[0].length === 0) re.lastIndex++;
    }
    return out + esc(code.slice(last));
  }

  const LANG_LABELS = { psc: 'PSeInt', py: 'Python', out: 'Resultado' };

  // Copia texto al portapapeles (con alternativa para navegadores antiguos)
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  // Construye un bloque de código completo: encabezado, botón Copiar y código resaltado
  function buildCodeBlock(lang, code) {
    const wrap = el('div', 'code-block code-' + lang);
    const head = el('div', 'code-head');
    head.appendChild(el('span', '', LANG_LABELS[lang] || lang));

    if (lang !== 'out') {
      const btn = el('button', 'copy-btn', 'Copiar');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Copiar código ' + LANG_LABELS[lang]);
      btn.addEventListener('click', function () {
        copyText(code).then(function () {
          btn.textContent = '¡Copiado!';
        }).catch(function () {
          btn.textContent = 'No se pudo copiar';
        }).then(function () {
          setTimeout(function () { btn.textContent = 'Copiar'; }, 1600);
        });
      });
      head.appendChild(btn);
    }

    const pre = el('pre');
    const codeEl = el('code');
    codeEl.innerHTML = lang === 'out' ? esc(code) : highlight(code, lang);
    pre.appendChild(codeEl);
    wrap.appendChild(head);
    wrap.appendChild(pre);
    return wrap;
  }

  // Convierte todos los <pre data-code="..."> del HTML en bloques de código
  function enhanceStaticCode() {
    document.querySelectorAll('pre[data-code]').forEach(function (pre) {
      const lang = pre.getAttribute('data-code');
      const code = pre.textContent.replace(/^\n+|\s+$/g, '');
      pre.replaceWith(buildCodeBlock(lang, code));
    });
  }

  /* =======================================================
     4. DATOS DE LOS EJERCICIOS
     Cada solución es una lista de bloques:
       ['p', texto]  párrafo     ['ul', [..]]  lista
       ['psc', código]  ['py', código]  ['out', salida]
     ======================================================= */
  const LEVELS = [
    { n: 1, title: 'Nivel 1: Comprensión', desc: 'Entiende cómo se definen, se llaman y se comportan las funciones.' },
    { n: 2, title: 'Nivel 2: Aplicación', desc: 'Elige el código correcto para resolver tareas con funciones.' },
    { n: 3, title: 'Nivel 3: Integración', desc: 'Combina funciones, listas y condicionales en programas completos.' }
  ];
  const STEPS = ['Lee el enunciado y el código de ejemplo.', 'Piensa el resultado antes de mirar las opciones.', 'Elige una opción y pulsa Comprobar respuesta. Si te atoras, usa la pista.'];
  // [nivel, título, enunciado, opciones, índice correcto, explicación, pista, código (opcional)]
  const RAW = [
    [1, 'Mensaje de bienvenida', 'La función de abajo está definida, pero al ejecutar el programa no se muestra nada. ¿Qué instrucción falta?', ['`bienvenida`', '`bienvenida()`', '`def bienvenida()`', '`return bienvenida`'], 1, 'Definir una función no la ejecuta: hay que llamarla con su nombre y paréntesis.', 'Para llamar una función se escribe su nombre seguido de paréntesis.', 'def bienvenida():\n    print("Bienvenido")'],
    [1, 'Saluda al usuario', '¿Cuál definición recibe un nombre y lo saluda?', ['`def saludar(): print("Hola", nombre)`', '`def saludar(nombre): print("Hola", nombre)`', '`def saludar nombre: print("Hola", nombre)`', '`saludar(nombre): print("Hola", nombre)`'], 1, 'Se usa def, el nombre, el parámetro entre paréntesis y dos puntos. Sin parámetro, la variable nombre no existiría dentro de la función.', 'El dato que recibe la función va entre los paréntesis de la definición.'],
    [1, 'Suma de dos números', '¿Qué muestra `sumar(4, 6)`?', ['10', '46', 'a + b', 'None'], 0, 'Los argumentos 4 y 6 van a los parámetros a y b, y se muestra 4 + 6 = 10.', 'Los argumentos se asignan a los parámetros en orden.', 'def sumar(a, b):\n    print(a + b)'],
    [1, 'print o return', 'Con las funciones de abajo, ¿qué valen `x = f(2, 3)` y `y = g(2, 3)`?', ['x es 5 e y es 5', 'x es None e y es 5', 'x es 5 e y es None', 'x e y son None'], 1, 'f solo muestra 5 en pantalla y devuelve None; g devuelve 5, que se guarda en y.', '¿Cuál de las dos funciones tiene return?', 'def f(a, b):\n    print(a + b)\n\ndef g(a, b):\n    return a + b'],
    [1, 'Resultado de llamadas', '¿Qué muestra `print(doble(doble(3)))`?', ['6', '12', '9', 'Un error'], 1, 'La llamada interior da 6 y la exterior duplica ese 6: 12.', 'Resuelve primero la llamada de adentro.', 'def doble(n):\n    return n * 2'],
    [2, 'Precio con descuento', '¿Qué línea hace que `precio_final(200, 10)` devuelva 180.0?', ['`return precio - descuento`', '`return precio * descuento / 100`', '`return precio - precio * descuento / 100`', '`print(precio - descuento)`'], 2, 'El 10% de 200 es 20 (200 * 10 / 100) y 200 - 20 = 180.0. Se usa return para entregar el valor.', 'Calcula primero el descuento en dinero y réstalo del precio.', 'def precio_final(precio, descuento):\n    ...'],
    [2, 'Promedio de tres calificaciones', '¿Qué línea devuelve correctamente el promedio?', ['`return a + b + c / 3`', '`return (a + b + c) / 3`', '`print((a + b + c) / 3)`', '`return (a + b + c) / 2`'], 1, 'Hacen falta paréntesis para sumar antes de dividir, y return para devolver el valor.', 'Recuerda la jerarquía de operaciones.', 'def promedio(a, b, c):\n    ...'],
    [2, 'Longitud de una palabra', '¿Qué instrucción devuelve la longitud de `palabra`?', ['`return palabra.len()`', '`return length(palabra)`', '`return len(palabra)`', '`return palabra[len]`'], 2, 'len() es una función integrada: se escribe len(palabra).', 'len() recibe el dato dentro de los paréntesis.', 'def longitud(palabra):\n    ...'],
    [2, 'Mayor y menor de una lista', '¿Cuál es la forma correcta de devolver el mayor y el menor y de recibirlos?', ['`return max(numeros), min(numeros)` y se reciben con `mayor, menor = extremos(lista)`', 'Dos `return` seguidos: uno para el mayor y otro para el menor', '`print(max, min)` y se reciben con `mayor, menor = extremos(lista)`', '`return max(numeros) + min(numeros)`'], 0, 'Una función puede devolver varios valores separados por coma (una tupla). Un segundo return nunca se ejecutaría, porque el primero termina la función.', 'Varios valores se devuelven separados por comas.', 'def extremos(numeros):\n    ...'],
    [2, 'Texto limpio y en mayúsculas', 'Con `texto = "  hola  "`, ¿qué expresión devuelve «HOLA»?', ['`texto.upper`', '`texto.strip().upper()`', '`upper(texto.strip())`', '`texto.strip(upper)`'], 1, 'Los métodos se encadenan: strip() quita los espacios exteriores y upper() convierte a mayúsculas. Los paréntesis son obligatorios.', 'Son métodos: se escriben con punto y paréntesis.'],
    [3, 'Calculadora con funciones', 'El usuario eligió multiplicar con a = 6 y b = 4. ¿Cómo llama el programa principal a la función correcta y guarda el resultado?', ['`multiplicar(6, 4) = resultado`', '`resultado = multiplicar`', '`resultado = multiplicar(6, 4)`', '`print(multiplicar)`'], 2, 'Se llama con paréntesis y argumentos, y return entrega 24, que se guarda en resultado.', 'Para guardar el valor que devuelve una función, usa la asignación.', 'def sumar(a, b):\n    return a + b\n\ndef restar(a, b):\n    return a - b\n\ndef multiplicar(a, b):\n    return a * b'],
    [3, 'Registro de productos', 'Al final del programa, ¿cuántos elementos tiene `productos` y por qué?', ['2: la función modifica la lista original con append', '0: la lista de la función es otra distinta', '2, pero solo si la función usa return', '1: solo se guarda el último'], 0, 'Las listas son mutables: append cambia la lista que se envió, sin necesidad de return.', 'Piensa si append modifica la lista o crea otra.', 'productos = []\n\ndef registrar(lista, nombre):\n    lista.append(nombre)\n\nregistrar(productos, "pan")\nregistrar(productos, "leche")'],
    [3, 'Sistema de calificaciones', '¿Qué muestra el programa?', ['Reprobado', 'Aprobado', '71.67', 'None'], 1, 'promedio(80, 65, 70) = 215 / 3, aproximadamente 71.67, que es mayor o igual a 70, así que resultado devuelve «Aprobado».', 'Calcula el promedio y luego aplica la condición.', 'def promedio(a, b, c):\n    return (a + b + c) / 3\n\ndef resultado(p):\n    if p >= 70:\n        return "Aprobado"\n    else:\n        return "Reprobado"\n\np = promedio(80, 65, 70)\nprint(resultado(p))'],
    [3, 'Suma, promedio, máximo y mínimo', '¿Qué muestra el programa?', ['18 6 8 4', '18 6.0 8 4', '18 6.0 4 8', '6.0 18 8 4'], 1, 'La suma es 18, el promedio 18 / 3 = 6.0 (la división siempre da decimal), el máximo 8 y el mínimo 4, en el orden del return.', 'El orden de los valores sigue el orden del return, y / siempre da decimal.', 'def estadisticas(lista):\n    return sum(lista), sum(lista) / len(lista), max(lista), min(lista)\n\ns, p, mx, mn = estadisticas([4, 8, 6])\nprint(s, p, mx, mn)']
  ];
  const EXERCISES = RAW.map(function (r, i) {
    return { id: i + 1, level: r[0], title: r[1], desc: r[2], options: r[3], answer: r[4], why: r[5], hint: r[6], code: r[7] };
  });

  /* =======================================================
     5. DATOS DE LA EVALUACIÓN FINAL
     topic = tema que se recomienda repasar si se falla
     ======================================================= */
  const QUIZ = [
    { topic: 'Concepto y utilidad de las funciones', q: '¿Qué es una función?', options: ['Un dato que se guarda en memoria', 'Un bloque de código con nombre que realiza una tarea', 'Un tipo de ciclo', 'Un error del programa'], answer: 1, why: 'Una función agrupa instrucciones bajo un nombre para poder reutilizarlas.' },
    { topic: 'Concepto y utilidad de las funciones', q: '¿Cuál es una ventaja de usar funciones?', options: ['Hacen que el programa sea más lento', 'Permiten reutilizar código y organizarlo', 'Evitan usar variables', 'Reemplazan los ciclos'], answer: 1, why: 'Se escribe una vez y se usa muchas veces; además el programa queda dividido en tareas.' },
    { topic: 'Definición y llamada de funciones', q: 'Si solo ejecutas `def saludar(): print("Hola")`, ¿qué ocurre?', options: ['Se muestra Hola', 'No se muestra nada: solo se definió la función', 'Error de sintaxis', 'Se muestra None'], answer: 1, why: 'Definir una función no la ejecuta; hay que llamarla con `saludar()`.' },
    { topic: 'Definición y llamada de funciones', q: '¿Cuál es la forma correcta de llamar a la función `saludar`?', options: ['`saludar`', '`def saludar()`', '`saludar()`', '`call saludar`'], answer: 2, why: 'Se escribe el nombre seguido de paréntesis.' },
    { topic: 'Parámetros y argumentos', q: 'En `saludar("Ana")`, ¿qué es `"Ana"`?', options: ['Un parámetro', 'Un argumento', 'Una función', 'Una variable global'], answer: 1, why: 'El argumento es el valor que se envía en la llamada; el parámetro es el nombre en la definición.' },
    { topic: 'Parámetros y argumentos', q: 'Con `def sumar(a, b)`, ¿qué ocurre al llamar `sumar(5)`?', options: ['Devuelve 5', 'TypeError: falta un argumento', 'Devuelve None', 'Suma 5 + 0'], answer: 1, why: 'La función espera dos argumentos y solo recibió uno.' },
    { topic: 'Valores predeterminados', q: 'Con `def saludar(nombre="Usuario")`, ¿qué muestra `saludar()` si imprime «Hola, nombre»?', options: ['Hola, nombre', 'Hola, Usuario', 'Un error', 'Hola, None'], answer: 1, why: 'Sin argumento, el parámetro usa su valor predeterminado.' },
    { topic: 'Return y print', q: '¿Qué devuelve una función que no tiene `return`?', options: ['0', 'Una cadena vacía', 'None', 'False'], answer: 2, why: 'Sin return explícito, Python devuelve None.' },
    { topic: 'Return y print', q: '¿Qué hace `return`?', options: ['Muestra un valor en pantalla', 'Entrega un valor y termina la función', 'Repite la función', 'Borra las variables'], answer: 1, why: 'return devuelve el resultado al lugar de la llamada y finaliza la función.' },
    { topic: 'Return y print', q: 'Si `f` contiene `return 1` y después `print(2)`, ¿qué muestra `print(f())`?', options: ['1 y luego 2', 'Solo 2', 'Solo 1', 'None'], answer: 2, why: 'Después del return la función termina, así que el print(2) nunca se ejecuta.' },
    { topic: 'Variables locales y globales', q: 'Una variable creada dentro de una función se llama...', options: ['Global', 'Local', 'Constante', 'Reservada'], answer: 1, why: 'Las variables locales viven solo dentro de su función.' },
    { topic: 'Variables locales y globales', q: '¿Qué error aparece al usar una variable local fuera de su función?', options: ['SyntaxError', 'IndexError', 'NameError', 'ValueError'], answer: 2, why: 'Fuera de la función esa variable no existe: NameError.' },
    { topic: 'Funciones integradas', q: '¿Qué devuelve `max([3, 9, 4])`?', options: ['3', '4', '9', '[9]'], answer: 2, why: 'max() devuelve el valor mayor.' },
    { topic: 'Funciones integradas', q: '¿Qué hace `sorted(lista)`?', options: ['Ordena la lista original y devuelve None', 'Devuelve una lista nueva ordenada sin modificar la original', 'Elimina duplicados', 'Invierte la lista'], answer: 1, why: 'sorted() devuelve una lista nueva; el método .sort() es el que modifica la original.' },
    { topic: 'Métodos de cadenas y listas', q: '¿Por qué `"hola".upper()` es un método y no una función?', options: ['Porque se escribe con punto sobre un objeto', 'Porque no lleva paréntesis', 'Porque es de Python 2', 'Porque modifica la cadena original'], answer: 0, why: 'Los métodos pertenecen a un objeto y se llaman con punto.' },
    { topic: 'Métodos de cadenas y listas', q: '¿Qué hace `lista.pop()` sin argumentos?', options: ['Agrega un elemento al final', 'Elimina y devuelve el último elemento', 'Ordena la lista', 'Cuenta los elementos'], answer: 1, why: 'pop() quita el último elemento y lo devuelve.' },
    { topic: 'Métodos de cadenas y listas', q: '¿Qué devuelve `"a,b".split(",")`?', options: ['"ab"', 'Una lista con dos cadenas', 'Un número', 'None'], answer: 1, why: 'split() divide la cadena y devuelve una lista.' },
    { topic: 'Funciones con condicionales y ciclos', q: 'Si `verificar_edad(edad)` devuelve «Mayor de edad» cuando `edad >= 18`, ¿qué devuelve `verificar_edad(20)`?', options: ['Menor de edad', 'Mayor de edad', 'None', 'Un error'], answer: 1, why: '20 >= 18 es verdadero, así que se ejecuta el primer return.' },
    { topic: 'Funciones con varios resultados', q: '¿Qué devuelve `return a, b`?', options: ['Una cadena', 'Una tupla con ambos valores', 'Solo a', 'Una función'], answer: 1, why: 'Python agrupa los valores en una tupla que se puede repartir en variables.' },
    { topic: 'Errores comunes', q: '¿Qué ocurre si llamas `saludar` sin paréntesis?', options: ['La función se ejecuta normalmente', 'La función no se ejecuta', 'Error de sintaxis', 'Devuelve None'], answer: 1, why: 'Sin paréntesis solo nombras la función; no la llamas.' }
  ];

  /* =======================================================
     6. NAVEGACIÓN ENTRE SECCIONES
     ======================================================= */
  const sections = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  const sidebar = $('#sidebar');
  const overlay = $('#overlay');
  const menuBtn = $('#menuBtn');
  const navList = $('#navList');
  const prevBtn = $('#prevBtn');
  const nextBtn = $('#nextBtn');
  const doneBtn = $('#doneBtn');
  const pagerInfo = $('#pagerInfo');
  const pagerMid = $('.pager-mid');
  const topbarTitle = $('#topbarTitle');

  const TOPIC_COUNT = sections.filter(function (s) { return s.dataset.kind === 'topic'; }).length;
  let navButtons = [];

  function sectionLabel(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return String(i + 1);
    return sec.dataset.kind === 'exercises' ? '✎' : '★';
  }

  function buildNav() {
    navList.innerHTML = '';
    navButtons = [];
    sections.forEach(function (sec, i) {
      if (i === 0) navList.appendChild(el('li', 'nav-divider', 'Módulos'));
      if (sec.dataset.kind === 'exercises') navList.appendChild(el('li', 'nav-divider', 'Práctica'));
      const li = el('li');
      const btn = el('button', 'nav-item');
      btn.type = 'button';
      btn.appendChild(el('span', 'nav-num', sectionLabel(i)));
      btn.appendChild(el('span', 'nav-text', sec.dataset.nav));
      btn.addEventListener('click', function () { showSection(i); });
      li.appendChild(btn);
      navList.appendChild(li);
      navButtons.push(btn);
    });
  }

  // ¿La sección i está completada?
  function isSectionDone(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return !!state.topics[sec.id];
    if (sec.dataset.kind === 'exercises') return exercisesDoneCount() === EXERCISES.length;
    return !!state.quiz;
  }

  function showSection(index, options) {
    options = options || {};
    if (index < 0 || index >= sections.length) return;
    state.current = index;
    saveState();

    sections.forEach(function (sec, k) { sec.classList.toggle('active', k === index); });

    const sec = sections[index];
    topbarTitle.textContent = sec.dataset.kind === 'topic'
      ? 'Módulo ' + (index + 1) + ' · ' + sec.dataset.nav
      : sec.dataset.nav;

    closeMenu();
    updatePager();
    updateNav();

    if (!options.noHash) {
      try { history.replaceState(null, '', '#' + sec.id); } catch (e) { /* ignorar */ }
    }
    if (!options.noScroll) window.scrollTo(0, 0);
    updateScrollBar();
  }

  function updateNav() {
    navButtons.forEach(function (btn, i) {
      const active = i === state.current;
      const done = isSectionDone(i);
      btn.classList.toggle('active', active);
      btn.classList.toggle('done', done);
      btn.querySelector('.nav-num').textContent = done ? '✓' : sectionLabel(i);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  // Botones inferiores: anterior, completar y siguiente
  function updatePager() {
    const i = state.current;
    const sec = sections[i];
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === sections.length - 1;
    nextBtn.textContent = i === sections.length - 2 ? 'Ir a la evaluación →' : 'Siguiente →';

    if (sec.dataset.kind === 'topic') {
      const done = !!state.topics[sec.id];
      doneBtn.hidden = false;
      doneBtn.classList.toggle('is-done', done);
      doneBtn.textContent = done ? '✓ Tema completado (clic para desmarcar)' : 'Marcar tema como completado';
      pagerInfo.textContent = 'Sección ' + (i + 1) + ' de ' + sections.length;
    } else {
      doneBtn.hidden = true;
      if (sec.dataset.kind === 'exercises') {
        pagerInfo.textContent = exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios completados';
      } else {
        pagerInfo.textContent = state.quiz
          ? 'Última calificación: ' + state.quiz.last + ' de ' + state.quiz.total
          : 'Aún no has resuelto la evaluación';
      }
    }
  }

  /* ----- Menú en móviles ----- */
  function openMenu() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  prevBtn.addEventListener('click', function () { showSection(state.current - 1); });
  nextBtn.addEventListener('click', function () { showSection(state.current + 1); });
  menuBtn.addEventListener('click', function () {
    sidebar.classList.contains('open') ? closeMenu() : openMenu();
  });
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  doneBtn.addEventListener('click', function () {
    const sec = sections[state.current];
    if (sec.dataset.kind !== 'topic') return;
    state.topics[sec.id] = !state.topics[sec.id];
    saveState();
    updateProgress();
    updatePager();
  });

  // Enlaces internos (por ejemplo, los subtemas 6.1 a 6.4) y botones atrás / adelante del navegador
  function goToHash(hash, scrollToTarget) {
    const id = decodeURIComponent((hash || '').replace('#', ''));
    if (!id) return false;
    const target = document.getElementById(id);
    if (!target) return false;
    const panel = target.closest('.panel');
    if (!panel) return false;
    const index = sections.indexOf(panel);
    const changed = index !== state.current;
    if (changed) showSection(index, { noScroll: true, noHash: true });
    if (scrollToTarget && target !== panel) target.scrollIntoView();
    else if (changed) window.scrollTo(0, 0);
    return true;
  }
  window.addEventListener('hashchange', function () { goToHash(location.hash, true); });

  /* =======================================================
     7. PROGRESO
     ======================================================= */
  const scrollBar = $('#scrollBar');

  // Progreso de lectura de la sección actual
  function updateScrollBar() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 100;
    scrollBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  window.addEventListener('resize', updateScrollBar);

  function topicsDoneCount() {
    return sections.filter(function (s) { return s.dataset.kind === 'topic' && state.topics[s.id]; }).length;
  }
  function exercisesDoneCount() {
    return EXERCISES.filter(function (ex) { return state.exercises[ex.id] && state.exercises[ex.id].done; }).length;
  }

  // Avance general: temas + ejercicios + evaluación
  function updateProgress() {
    const total = TOPIC_COUNT + EXERCISES.length + 1;
    const done = topicsDoneCount() + exercisesDoneCount() + (state.quiz ? 1 : 0);
    const pct = Math.round((done / total) * 100);

    $('#sideMeterFill').style.width = pct + '%';
    $('#topMeterFill').style.width = pct + '%';
    $('#sideProgressText').textContent = pct + '%';
    $('#topProgressText').textContent = pct + '%';
    $('#sideMeter').setAttribute('aria-valuenow', String(pct));
    $('#sideDetail').textContent =
      'Módulos: ' + topicsDoneCount() + '/' + TOPIC_COUNT +
      ' · Ejercicios: ' + exercisesDoneCount() + '/' + EXERCISES.length +
      ' · Evaluación: ' + (state.quiz ? 'hecha' : 'pendiente');

    $('#exerciseSummary').textContent =
      'Has completado ' + exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios.';
    updateNav();
  }

  /* =======================================================
     8. EJERCICIOS INTERACTIVOS
     ======================================================= */
  // Dibuja el contenido de una solución
  function renderSolution(container, blocks) {
    container.appendChild(el('h4', '', 'Solución'));
    blocks.forEach(function (block) {
      const kind = block[0];
      const content = block[1];
      if (kind === 'p') {
        const p = el('p');
        p.innerHTML = fmt(content);
        container.appendChild(p);
      } else if (kind === 'ul') {
        const ul = el('ul');
        content.forEach(function (item) {
          const li = el('li');
          li.innerHTML = fmt(item);
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } else {
        container.appendChild(buildCodeBlock(kind, content));
      }
    });
  }

  function renderExercises() {
    const list = $('#exerciseList');
    list.innerHTML = '';

    LEVELS.forEach(function (level) {
      list.appendChild(el('h2', 'level-title', level.title));
      list.appendChild(el('p', 'muted', level.desc));

      EXERCISES.filter(function (ex) { return ex.level === level.n; }).forEach(function (ex) {
        const saved = state.exercises[ex.id] || {};
        const card = el('article', 'card exercise');
        card.id = 'ex-' + ex.id;

        // Encabezado: número, título y estado
        const head = el('div', 'ex-head');
        head.appendChild(el('span', 'ex-num', 'Ejercicio ' + ex.id));
        head.appendChild(el('h3', '', ex.title));
        const status = el('span', 'ex-status');
        head.appendChild(status);
        card.appendChild(head);

        // Descripción e instrucciones
        const desc = el('p');
        desc.innerHTML = fmt(ex.desc);
        card.appendChild(desc);
        const ol = el('ol', 'ex-steps');
        STEPS.forEach(function (s) { ol.appendChild(el('li', '', s)); });
        card.appendChild(ol);

        if (ex.code) card.appendChild(buildCodeBlock('py', ex.code));

        // Opciones de respuesta
        const box = el('div', 'ex-options');
        const fb = el('p', 'q-expl');
        fb.hidden = true;
        fb.setAttribute('role', 'status');
        const clearMarks = function () {
          Array.prototype.forEach.call(box.children, function (o) { o.classList.remove('correct', 'wrong'); });
          fb.hidden = true;
        };
        ex.options.forEach(function (text, oi) {
          const opt = el('label', 'opt');
          const input = el('input');
          input.type = 'radio';
          input.name = 'ex' + ex.id;
          input.checked = saved.pick === oi;
          input.addEventListener('change', function () {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { pick: oi });
            saveState();
            clearMarks();
          });
          const span = el('span');
          span.innerHTML = fmt(text);
          opt.appendChild(input);
          opt.appendChild(span);
          box.appendChild(opt);
        });
        card.appendChild(box);
        card.appendChild(fb);
        const hintBox = el('p', 'q-expl');
        hintBox.hidden = true;
        hintBox.innerHTML = '<strong>Pista:</strong> ' + fmt(ex.hint);
        card.appendChild(hintBox);

        // Solución oculta
        const solution = el('div', 'ex-solution');
        solution.hidden = true;
        renderSolution(solution, [['p', 'Respuesta correcta: ' + ex.options[ex.answer]], ['p', ex.why]]);

        // Botones
        const actions = el('div', 'ex-actions');
        const checkBtn = el('button', 'btn btn-primary', 'Comprobar respuesta');
        checkBtn.type = 'button';
        const solBtn = el('button', 'btn', 'Ver solución');
        solBtn.type = 'button';
        solBtn.setAttribute('aria-expanded', 'false');
        solBtn.addEventListener('click', function () {
          solution.hidden = !solution.hidden;
          solBtn.textContent = solution.hidden ? 'Ver solución' : 'Ocultar solución';
          solBtn.setAttribute('aria-expanded', String(!solution.hidden));
        });

        const doneButton = el('button', 'btn btn-done');
        doneButton.type = 'button';
        const refresh = function () {
          const done = !!(state.exercises[ex.id] && state.exercises[ex.id].done);
          card.classList.toggle('done', done);
          doneButton.classList.toggle('is-done', done);
          doneButton.textContent = done ? '✓ Completado' : 'Marcar como completado';
          status.textContent = done ? 'Completado' : 'Pendiente';
        };
        doneButton.addEventListener('click', function () {
          const current = state.exercises[ex.id] || {};
          state.exercises[ex.id] = Object.assign({}, current, { done: !current.done });
          saveState();
          refresh();
          updateProgress();
          updatePager();
        });

        // Comprobar: marca la opción elegida y, si acierta, completa el ejercicio
        checkBtn.addEventListener('click', function () {
          const pick = (state.exercises[ex.id] || {}).pick;
          clearMarks();
          fb.hidden = false;
          if (pick === undefined) {
            fb.className = 'q-expl';
            fb.textContent = 'Elige una opción primero.';
            return;
          }
          const ok = pick === ex.answer;
          box.children[pick].classList.add(ok ? 'correct' : 'wrong');
          fb.className = 'q-expl ' + (ok ? 'good' : 'bad');
          fb.textContent = ok
            ? '¡Correcto! Abre la solución si quieres repasar la explicación.'
            : 'Todavía no. Vuelve a leer el enunciado e inténtalo de nuevo, o consulta la solución.';
          if (ok) {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { done: true });
            saveState();
            refresh();
            updateProgress();
            updatePager();
          }
        });
        refresh();

        const hintBtn = el('button', 'btn', 'Ver pista');
        hintBtn.type = 'button';
        hintBtn.addEventListener('click', function () {
          hintBox.hidden = !hintBox.hidden;
          hintBtn.textContent = hintBox.hidden ? 'Ver pista' : 'Ocultar pista';
        });
        actions.appendChild(checkBtn);
        actions.appendChild(hintBtn);
        actions.appendChild(solBtn);
        actions.appendChild(doneButton);
        card.appendChild(actions);
        card.appendChild(solution);
        list.appendChild(card);
      });
    });
  }

  /* =======================================================
     9. EVALUACIÓN FINAL
     ======================================================= */
  function renderQuizSummary() {
    const box = $('#quizSummary');
    box.textContent = state.quiz
      ? 'Último intento: ' + state.quiz.last + ' de ' + state.quiz.total + ' · Mejor resultado: ' + state.quiz.best + ' de ' + state.quiz.total
      : QUIZ.length + ' preguntas de opción múltiple. Elige una respuesta en cada una y pulsa Calificar.';
  }

  function renderQuiz() {
    const box = $('#quizBox');
    box.innerHTML = '';
    renderQuizSummary();

    const form = el('form');
    form.noValidate = true;

    QUIZ.forEach(function (item, qi) {
      const fs = el('fieldset', 'q');
      const legend = el('legend');
      legend.innerHTML = (qi + 1) + '. ' + fmt(item.q);
      fs.appendChild(legend);

      item.options.forEach(function (text, oi) {
        const opt = el('label', 'opt');
        const input = el('input');
        input.type = 'radio';
        input.name = 'q' + qi;
        input.value = String(oi);
        const span = el('span');
        span.innerHTML = fmt(text);
        opt.appendChild(input);
        opt.appendChild(span);
        fs.appendChild(opt);
      });
      form.appendChild(fs);
    });

    const message = el('p', 'muted');
    message.setAttribute('role', 'status');
    const submit = el('button', 'btn btn-primary', 'Calificar');
    submit.type = 'submit';
    form.appendChild(submit);
    form.appendChild(message);
    box.appendChild(form);

    const results = el('div');
    box.appendChild(results);

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Revisar que todas las preguntas tengan respuesta
      const picks = QUIZ.map(function (_, qi) {
        const checked = form.querySelector('input[name="q' + qi + '"]:checked');
        return checked ? Number(checked.value) : null;
      });
      const missing = picks.filter(function (p) { return p === null; }).length;
      if (missing > 0) {
        message.textContent = 'Te faltan ' + missing + ' pregunta(s) por responder.';
        const first = picks.indexOf(null);
        form.querySelectorAll('fieldset')[first].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      message.textContent = '';

      // Calificar y mostrar retroalimentación por pregunta
      let correct = 0;
      form.querySelectorAll('fieldset').forEach(function (fs, qi) {
        const item = QUIZ[qi];
        const ok = picks[qi] === item.answer;
        if (ok) correct++;
        const labels = fs.querySelectorAll('.opt');
        labels.forEach(function (opt, oi) {
          opt.querySelector('input').disabled = true;
          if (oi === item.answer) opt.classList.add('correct');
          else if (oi === picks[qi]) opt.classList.add('wrong');
        });
        const expl = el('p', 'q-expl ' + (ok ? 'good' : 'bad'));
        expl.innerHTML = '<strong>' + (ok ? 'Correcto. ' : 'Incorrecto. ') + '</strong>' + fmt(item.why);
        fs.appendChild(expl);
      });
      submit.hidden = true;

      // Guardar resultado
      const total = QUIZ.length;
      const best = state.quiz ? Math.max(state.quiz.best, correct) : correct;
      state.quiz = { last: correct, best: best, total: total };
      saveState();
      renderQuizSummary();
      updateProgress();
      updatePager();

      // Tarjeta con la calificación
      const pct = Math.round((correct / total) * 100);
      const grade = ((correct / total) * 10).toFixed(1);
      let msg = 'Repasa los temas y vuelve a intentarlo. ¡Tú puedes!';
      if (pct >= 90) msg = '¡Excelente! Dominas las funciones.';
      else if (pct >= 70) msg = '¡Muy bien! Solo repasa las preguntas que fallaste.';
      else if (pct >= 50) msg = 'Vas por buen camino. Revisa los temas de las preguntas incorrectas.';

      results.innerHTML = '';
      const card = el('div', 'score-card');
      card.setAttribute('role', 'status');
      card.appendChild(el('div', 'score-big', correct + ' / ' + total));
      card.appendChild(el('p', '', 'Calificación: ' + grade + ' de 10 (' + pct + '% de aciertos)'));
      card.appendChild(el('p', '', 'Correctas: ' + correct + ' · Incorrectas: ' + (total - correct)));
      card.appendChild(el('p', '', msg));
      const weak = [];
      QUIZ.forEach(function (item, qi) {
        if (picks[qi] !== item.answer && weak.indexOf(item.topic) === -1) weak.push(item.topic);
      });
      if (weak.length) {
        card.appendChild(el('p', '', 'Temas que necesitas repasar:'));
        const ul = el('ul');
        weak.forEach(function (t) { ul.appendChild(el('li', '', t)); });
        card.appendChild(ul);
      }
      const retry = el('button', 'btn btn-primary', 'Intentar de nuevo');
      retry.type = 'button';
      retry.style.marginTop = '14px';
      retry.addEventListener('click', function () {
        renderQuiz();
        $('#evaluacion').scrollIntoView();
        window.scrollTo(0, 0);
      });
      card.appendChild(retry);
      results.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* =======================================================
     10. DEMO DE LA VARIABLE (TEMA 3)
     ======================================================= */
  function initDemo() {
    const box = $('#demoBox');
    const value = $('#demoValue');
    if (!box || !value) return;
    let edad = 25;
    function show() {
      value.textContent = String(edad);
      box.classList.remove('flash');
      void box.offsetWidth; // reinicia la animación
      box.classList.add('flash');
    }
    $('#demoInc').addEventListener('click', function () { edad = edad + 1; show(); });
    $('#demoReset').addEventListener('click', function () { edad = 25; show(); });
  }

  /* =======================================================
     10. COMPONENTES INTERACTIVOS (recorrido paso a paso y máquina)
     ======================================================= */
  function initTrace() {
    document.querySelectorAll('.trace').forEach(function (box) {
      const lines = ['def sumar(a, b):', '    return a + b', '', 'resultado = sumar(5, 3)', 'print(resultado)'];
      const steps = [
        { line: 0, title: '1. Definir', text: 'Python lee la definición y guarda la función con el nombre sumar. Todavía no se ejecuta nada.', state: 'sumar guardada' },
        { line: 3, title: '2. Llamar', text: 'Python encuentra sumar(5, 3): es una llamada. Salta a la definición de la función.', state: 'llamada a sumar' },
        { line: 0, title: '3. Enviar argumentos', text: 'Los argumentos se asignan en orden: 5 va al parámetro a y 3 al parámetro b.', state: 'a = 5 · b = 3' },
        { line: 1, title: '4. Procesar', text: 'La función calcula a + b, es decir, 5 + 3 = 8.', state: 'a = 5 · b = 3 · cálculo: 8' },
        { line: 1, title: '5. return', text: 'return entrega el 8 al lugar donde se llamó la función, y la función termina.', state: 'devuelve 8' },
        { line: 3, title: '6. Recibir el resultado', text: 'El valor devuelto se guarda en la variable resultado.', state: 'resultado = 8' },
        { line: 4, title: '7. Mostrar', text: 'print muestra en pantalla el valor guardado.', state: 'resultado = 8 · pantalla: 8' }
      ];
      let i = 0;
      box.innerHTML = '';
      const pre = el('pre');
      const spans = lines.map(function (l) {
        const s = el('span', 'trace-line');
        s.innerHTML = highlight(l, 'py') || ' ';
        pre.appendChild(s);
        return s;
      });
      const title = el('div', 'trace-title');
      const text = el('p');
      const state = el('div', 'trace-state');
      const bar = el('div', 'ex-actions');
      const prev = el('button', 'btn', '← Paso anterior');
      const next = el('button', 'btn btn-primary', 'Siguiente paso →');
      const reset = el('button', 'btn', 'Reiniciar');
      [prev, next, reset].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
      [pre, title, text, state, bar].forEach(function (n) { box.appendChild(n); });
      const draw = function () {
        const s = steps[i];
        spans.forEach(function (sp, k) { sp.classList.toggle('on', k === s.line); });
        title.textContent = s.title + ' (' + (i + 1) + ' de ' + steps.length + ')';
        text.textContent = s.text;
        state.textContent = 'Estado: ' + s.state;
        prev.disabled = i === 0;
        next.disabled = i === steps.length - 1;
      };
      prev.addEventListener('click', function () { if (i > 0) { i--; draw(); } });
      next.addEventListener('click', function () { if (i < steps.length - 1) { i++; draw(); } });
      reset.addEventListener('click', function () { i = 0; draw(); });
      draw();
    });
  }

  // «Máquina» de funciones: entrada → procesamiento → resultado
  function initMachine() {
    const FUNCS = {
      'sumar(a, b)': { p: ['a', 'b'], d: [5, 3], proc: function (v) { return v[0] + ' + ' + v[1]; }, run: function (v) { return v[0] + v[1]; } },
      'descuento(precio, porcentaje)': { p: ['precio', 'porcentaje'], d: [200, 10], dec: true, proc: function (v) { return v[0] + ' - ' + v[0] + ' * ' + v[1] + ' / 100'; }, run: function (v) { return v[0] - v[0] * v[1] / 100; } },
      'promedio(a, b, c)': { p: ['a', 'b', 'c'], d: [8, 9, 10], dec: true, proc: function (v) { return '(' + v.join(' + ') + ') / 3'; }, run: function (v) { return (v[0] + v[1] + v[2]) / 3; } }
    };
    document.querySelectorAll('.machine').forEach(function (box) {
      box.innerHTML = '';
      const lab = el('label', 'tester-f');
      lab.appendChild(el('span', '', 'función'));
      const sel = el('select');
      Object.keys(FUNCS).forEach(function (k) { const o = el('option', '', k); o.value = k; sel.appendChild(o); });
      lab.appendChild(sel);
      box.appendChild(lab);
      const fields = el('div', 'machine-fields');
      const out = el('div', 'flow machine-out');
      box.appendChild(fields);
      box.appendChild(out);
      let inputs = [];
      const draw = function () {
        const f = FUNCS[sel.value];
        const v = inputs.map(function (i) { return parseFloat(i.value); });
        if (v.some(isNaN)) { out.innerHTML = '<p>Escribe números en todos los campos.</p>'; return; }
        const r = Math.round(f.run(v) * 1e10) / 1e10;
        const shown = f.dec && Number.isInteger(r) ? r.toFixed(1) : String(r);
        out.innerHTML = '<div class="flow-step"><strong>Entrada</strong>' + f.p.map(function (n, k) { return n + ' = ' + v[k]; }).join(', ') + '</div>' +
          '<span class="flow-arrow">→</span><div class="flow-step"><strong>Procesamiento</strong>' + esc(f.proc(v)) + '</div>' +
          '<span class="flow-arrow">→</span><div class="flow-step"><strong>Resultado (return)</strong>' + shown + '</div>';
      };
      const build = function () {
        const f = FUNCS[sel.value];
        fields.innerHTML = '';
        inputs = f.p.map(function (n, k) {
          const l = el('label', 'tester-f');
          l.appendChild(el('span', '', n));
          const i = el('input');
          i.type = 'text';
          i.value = f.d[k];
          i.style.width = '7ch';
          i.addEventListener('input', draw);
          l.appendChild(i);
          fields.appendChild(l);
          return i;
        });
        draw();
      };
      sel.addEventListener('change', build);
      build();
    });
  }

  /* =======================================================
     11. INICIO
     ======================================================= */
  function resetProgress() {
    if (!window.confirm('¿Seguro que quieres borrar todo tu progreso, tus respuestas y tu calificación?')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignorar */ }
    state = defaultState();
    renderExercises();
    renderQuiz();
    updateProgress();
    showSection(0);
  }
  $('#resetBtn').addEventListener('click', resetProgress);

  function init() {
    enhanceStaticCode();
    buildNav();
    renderExercises();
    renderQuiz();
    initDemo();
    initTrace();
    initMachine();
    updateProgress();

    // Sección inicial: la del enlace (#tema-3, #t6-2...) o la última que visitó el estudiante
    let start = Math.min(Math.max(Number(state.current) || 0, 0), sections.length - 1);
    showSection(start, { noScroll: true, noHash: true });
    if (!goToHash(location.hash, true)) {
      showSection(start, { noScroll: true });
    }
    updateScrollBar();
  }

  init();
})();

# Control y Administración de Ahorros

Aplicación web sencilla para registrar y consultar ingresos y retiros personales, definir una meta de ahorro y revisar el saldo y el progreso asociado.

## Problema que resuelve

Llevar un registro de ahorros y gastos puede dificultar saber cuánto dinero se ha ingresado, cuánto se ha retirado y cuánto queda disponible. Esta aplicación organiza esos movimientos en un historial y calcula un resumen a partir de los datos registrados. La información se almacena en el navegador del usuario, sin un servidor o una cuenta de usuario.

## Funcionalidades

- **Panel principal:** muestra el saldo disponible, el total de ingresos, el total de retiros y el progreso de la meta.
- **Meta de ahorro:** permite establecer o actualizar el nombre y el monto objetivo.
- **Movimientos:** registra ingresos y retiros con monto, descripción y fecha. Permite editar y eliminar movimientos.
- **Validaciones:** exige datos válidos y evita registrar retiros que superen el saldo disponible.
- **Historial:** muestra los movimientos del más reciente al más antiguo, con filtros por tipo y búsqueda por descripción.
- **Resumen:** presenta el número de operaciones, el promedio de los ingresos y el monto restante para alcanzar la meta.
- **Respaldo:** exporta el estado actual como un archivo `respaldo-ahorros.json`.
- **Reinicio:** permite borrar los datos guardados y volver al estado inicial después de confirmar la acción.
- **Diseño adaptable:** organiza el contenido para distintas anchuras de pantalla e incluye desplazamiento horizontal para la tabla en pantallas estrechas.

Los importes se presentan en dólares estadounidenses con dos decimales. El progreso de la meta se calcula usando el saldo disponible y se limita a un máximo de 100 %.

## Estructura del proyecto

```text
.
├── index.html   # Estructura de la página y formularios
├── styles.css   # Estilos y adaptación visual
├── main.js      # Interacciones, cálculos, validaciones y almacenamiento
├── data.json    # Estado inicial usado como plantilla
└── README.md    # Documentación del proyecto
```

### Tecnologías y datos

- **HTML5 (`index.html`):** define las secciones de resumen, meta, registro de movimientos, historial y reporte.
- **CSS3 (`styles.css`):** define la presentación visual, los componentes y los ajustes para pantallas pequeñas.
- **JavaScript ES6+ (`main.js`):** gestiona los eventos de la interfaz, las operaciones y los cálculos, y actualiza la página mediante el DOM.
- **JSON (`data.json`):** proporciona la estructura inicial de metadatos, meta y registros vacíos. Se intenta cargar cuando no hay datos válidos guardados en el navegador.
- **LocalStorage:** conserva la meta y los movimientos en el navegador bajo la clave `unitec_app_ahorro_v1`.

No se requiere un proceso de compilación ni instalar dependencias para ejecutar la aplicación.

## Ejecución local

1. Descarga o clona el proyecto y conserva `index.html`, `styles.css`, `main.js` y `data.json` en la misma carpeta.
2. Inicia un servidor web estático desde esa carpeta. Por ejemplo, si tienes Python instalado:

   ```bash
   python -m http.server 8000
   ```

   En algunos sistemas, el comando disponible puede ser `python3` en lugar de `python`.

3. Abre `http://localhost:8000` en un navegador moderno.

Se recomienda usar un servidor local en vez de abrir `index.html` directamente como archivo: algunos navegadores bloquean la lectura de `data.json` mediante `fetch` bajo `file://`. En ese caso, la aplicación puede iniciar con su estructura predeterminada vacía, pero no cargará la plantilla desde el archivo JSON.

## Publicación en la web

1. Publica los cuatro archivos de la aplicación (`index.html`, `styles.css`, `main.js` y `data.json`) en el directorio raíz de un servicio de alojamiento para sitios estáticos.
2. Comprueba que queden en la misma ubicación y que `data.json` pueda solicitarse desde la dirección del sitio.
3. Abre la URL pública con un navegador moderno.

La aplicación no incluye servidor ni sincronización entre dispositivos. Los cambios se guardan en el `localStorage` del navegador y del origen web donde se utiliza; el archivo exportado sirve como respaldo descargable, pero no se importa automáticamente.
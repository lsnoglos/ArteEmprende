# ArteEmprende · León
[Catálogo](https://lsnoglos.github.io/ArteEmprende/) · HTML5, CSS y JavaScript, sin dependencias en el cliente.

Para ver localmente, ejecutar `python -m http.server 8123 -d site`. Las pruebas de interfaz en smoke.py usan Chrome y Playwright con la muestra inicial. Ejecutar `node test.mjs` para las reglas de publicación.

## Fuente y alcance
Proyecto de Graduación, UCC Campus León, 2026. Tabla 4 y fichas de observación para rubros y ubicaciones. Los 180 modelos son propuestas, no inventarios confirmados. Referencia histórica sobre almíbares de Yamila [El 19 Digital](https://www.el19digital.com/articulos/ver/75024-almibar-leones-una-delicia-que-enamora). Imágenes ilustrativas generadas con IA, compartidas por tipo de pieza. Sustituir por fotos autorizadas en site/imagenes usando nombres simples sin espacios.

## Configuración de la hoja privada (ya aplicada)
1. En un proyecto de Google Cloud habilitar Google Sheets API, IAM Service Account Credentials y Security Token Service. Crear una cuenta de servicio dedicada sin roles de proyecto y compartir únicamente la hoja como Lector con su correo.
2. Configurar [federación de identidades para GitHub Actions](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account) con emisor https://token.actions.githubusercontent.com y mapeos google.subject=assertion.sub, attribute.repository_id=assertion.repository_id. Restringir el proveedor con esta condición CEL.
```
assertion.repository_id == '1504532294' && assertion.repository_owner_id == '168380800' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'lsnoglos/ArteEmprende/.github/workflows/pages.yml@refs/heads/main'
```
3. Conceder roles/iam.workloadIdentityUser sobre esa cuenta solo al principalSet del pool dedicado terminado en /attribute.repository_id/1504532294. Proteger main y revisar cambios del flujo antes de incorporarlos.
4. El flujo .github/workflows/pages.yml incluye los identificadores del proveedor, de la cuenta y de la hoja. Son públicos y no otorgan acceso por sí solos. Mantener la hoja privada y evitar claves JSON.
5. GitHub Actions lee la hoja con credenciales temporales al publicar main y cada diez minutos a partir del minuto 7, sujeto a la disponibilidad de los ejecutores. Para actualizar antes, abrir [Actions](https://github.com/lsnoglos/ArteEmprende/actions/workflows/pages.yml), elegir Run workflow y seleccionar main. La copia del repositorio sirve para pruebas locales. El despliegue la reemplaza con los datos de la hoja dentro del artefacto de Pages. Ante error no se sobrescribe la publicación anterior. Para retirar datos urgentes, ejecutar manualmente y verificar el resultado.

## Edición
Mantener encabezados y orden. En Negocios asignar ID único, nombre, dirección, rubro e imagen. En Productos enlazar ID negocio y asignar otro ID único. Usar letras minúsculas sin tildes, números y guiones para los ID. Usar Visible = Sí para publicar. Solo un número autorizado con Publicar número = Sí se incluirá en el JSON público. Todo número usado en WhatsApp resulta visible al visitante. Evitar datos internos en las columnas públicas. Guía contiene el índice de imágenes.

## Precios y ofertas
En Productos, I es el precio normal en córdobas. J recibe un porcentaje entero de 0 a 100 (escribir 20, sin el signo). K recibe el último día de promoción como fecha. El enlace a WhatsApp añade el porcentaje solo durante la promoción. El catálogo mantiene el precio normal si falta el vencimiento o el descuento. Sin precio muestra «Consultar precio». Los cambios llegan con la sincronización y la promoción vence a medianoche de Nicaragua aunque no haya otro despliegue.

## Fotos en Google Drive
Subir el archivo directamente a la carpeta de ArteEmprende. En Productos E o Negocios G pegar el enlace de Drive como texto, el ID o el nombre único del archivo. Para actualizarlo conservando el enlace, subir una nueva versión en Drive. La portada usa el nombre 16-portada-arteemprende. Los nombres originales 0.webp a 15.webp siguen funcionando como alias. La búsqueda por nombre también admite una extensión distinta si la coincidencia es única.

Compartir solo la carpeta con la cuenta de servicio como Lector y habilitar Drive API en el proyecto. La publicación procesa solo las imágenes seleccionadas por filas visibles y la portada. Las fotos elegidas pasan a ser públicas como copias WebP sin metadatos. El sitio no necesita iniciar sesión. No pegar enlaces que contengan información privada en otras columnas.

Se admiten JPG, PNG, WebP, GIF (primer fotograma), AVIF y TIFF. BMP y HEIC dependen de ImageMagick y sus códecs en el ejecutor. Hasta 25 MiB por archivo y 50 megapíxeles en el decodificador principal. No se importan carpetas anidadas, accesos directos, PDF ni SVG externos. Archivos incompatibles o inaccesibles usan una imagen local de respaldo. Revisar el paso node sync.mjs para conocer el total procesado.

## Administración privada
El código en admin se instala como aplicación web de Google Apps Script en un proyecto independiente privado del dueño de la hoja y la carpeta. El directorio site es el único que se publica. No conceder acceso al proyecto, hojas ni carpeta a los comerciantes.

1. Compilar desde la raíz con las variables de entorno CATALOGO, PRIVADO y FOTOS (identificadores de hoja comercial, hoja de permisos y carpeta respectivamente) mediante `node admin/compilar.mjs`. Copiar el contenido completo del archivo privado ArteEmprende.txt en Código.gs. No subir ese archivo al repositorio.
2. Implementar como aplicación web, ejecutar como el propietario y permitir solo usuarios con cuenta Google. Abrir la URL /exec desde el propietario. Comprobar que Panel!A2 contiene la URL de la implementación. Si queda vacía, pegar allí la URL /exec. El enlace aparecerá al pie de la página en la siguiente publicación.
3. Para cuentas externas cuando Google no entregue el correo al script, configurar un cliente OAuth de aplicación web en Google Cloud. Registrar únicamente la URL /exec exacta como redirección autorizada y usar los permisos openid y email. Configurar la audiencia externa y, si está en pruebas, los usuarios de prueba. Guardar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en Propiedades del script. Nunca añadir el secreto a las hojas, HTML o GitHub. Si la organización impide acceso externo, usar una implementación autorizada por su administrador. La identidad externa se vincula a la cuenta verificada de Gmail o Workspace en el primer ingreso.
4. El registro privado Usuarios tiene Correo, Rol, Negocio, Estado e Identidad Google. Una fila por correo, sin duplicados. Un Administrador usa * y únicamente se configura desde esa hoja. Los propietarios se autorizan en Accesos. Para cambiar al propietario de negocio, suspender su permiso anterior y reasignar su fila en el registro privado. No borrar el identificador de Google salvo al reemplazar una identidad verificada. El historial guarda los cambios hechos desde el panel. El panel muestra los últimos 60 movimientos del negocio entre las 500 entradas recientes.
5. Verificar en una ventana privada con una cuenta autorizada y otra sin acceso antes de entregar el enlace. No publicar información personal en campos públicos. Para actualizar el script editar la implementación existente y crear una versión, conservando la URL.

Guardar actualiza la hoja y la sincronización programada toma el último estado cada diez minutos, sujeto a las demoras de GitHub Actions. Las fechas de inicio y fin en Productos L y K son inclusivas según America/Managua. Para una baja reversible usar Deshabilitar, después Reactivar. Deshabilitar un negocio bloquea a sus propietarios y retira sus productos en la siguiente publicación. El historial y el control de ediciones simultáneas cubren el panel. Las ediciones directas en Sheets no pasan por su bloqueo.

Pruebas con datos simulados mediante `node admin/test.mjs` y `python admin/ui-test.py`. La segunda requiere Chrome y Playwright. Ninguna de las dos modifica datos de producción.

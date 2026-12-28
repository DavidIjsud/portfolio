---
title: "Tu IA puede escribir un agente. Tú aún tienes que diseñarlo."
summary: "La IA puede generar el bucle, los esquemas de herramientas y las pruebas. La arquitectura, los límites, las comprobaciones y los registros de auditoría siguen siendo trabajo de una persona."
date: 2026-12-27
topic: ai
tags: [Agentes de IA, Flujos de trabajo, Arquitectura, Auditabilidad]
lang: es
---

Pasé varias tardes estudiando cómo se construyen agentes y workflows, leyendo el código línea por línea en VS Code y ejecutando partes del ejercicio del canal de soporte contra un modelo local. El código funcionaba. Pero la lección más interesante no fue que una IA pueda generar un agente.

Fue esta. **La IA puede escribir el código, pero la arquitectura, los límites, las comprobaciones y los registros tienen que venir de una persona.**

Eso suena obvio hasta que ves lo fácil que es para un agente desviarse. Un modelo puede llamar a la herramienta equivocada, inventar un detalle, meterse en un tema sin relación o describir con total seguridad un cambio que nunca ocurrió. Si solo le pides a una IA que "escriba un agente de atención al cliente" y publicas el resultado, estás confiando en un sistema cuyo comportamiento no has auditado de verdad.

Esto es lo que aprendí al desmontar un ejemplo pequeño, y las preguntas que me hago ahora antes de dar un agente por terminado.

## 1. Empieza con el mínimo de autonomía que funcione

El ejercicio que trabajé parte de una tarea estrecha: responder un mensaje de un cliente. La mayoría de los mensajes cae en una de tres categorías, una pregunta sobre equipaje, una interrupción de vuelo o algo distinto.

La tentación es entregarlo todo a un solo agente y dejar que decida todo. Un diseño más sereno empieza con un **workflow** a la entrada. El proceso es este.

1. Envías el mensaje del cliente a un modelo y le pides **una sola etiqueta**.
2. Tu código Python lee esa etiqueta y elige el siguiente paso.
3. Si la etiqueta es desconocida, el mensaje pasa a una persona.

La decisión completa del modelo en ese primer paso es una sola palabra. No elige el camino. No decide cuántos pasos vienen después. No llama al siguiente modelo. Eso lo hace mi código.

```
customer message
      |
  classify()          -> the model returns one word
      |
  handlers.get(label) -> Python picks the path
      |
      +-- baggage    -> answer with the policy
      +-- disruption -> run the agent
      +-- anything else -> hand to a human
```

Lo sorprendente es cuánta seguridad aporta esa forma. El modelo no puede inventar una ruta porque las únicas rutas son claves de un diccionario de Python. Si devuelve basura, la búsqueda cae en una persona. Si intenta escribir una respuesta larga, la petición limita los tokens de salida. El modelo hace un trabajo pequeño dentro de un sistema que yo puedo leer.

Esa es la primera regla práctica que me llevé: **usa un workflow cuando los pasos ya se conocen, y recurre a un agente solo cuando el camino tiene que descubrirse sobre la marcha.**

## 2. El modelo no ejecuta herramientas. Lo hace tu código.

La segunda lección fue donde tuve que corregir mi modelo mental.

Cuando un modelo devuelve una llamada a una herramienta, todavía no ha pasado nada. El modelo está entregando una nota que dice, en esencia: *"Por favor ejecuta la herramienta llamada `get_booking` con esta entrada"*. La respuesta son solo datos.

Tu código lee esa respuesta. Si el motivo de parada indica que el modelo terminó, devuelves su respuesta. Si indica que quiere usar una herramienta, tu bucle recorre la respuesta y llama a la función Python correspondiente por sí mismo.

Más o menos, el bucle hace esto:

```
for turn in range(1, MAX_TURNS + 1):
    response = call_the_model(messages, tools)
    messages.append(assistant_reply)

    if response.finished:
        return the_reply

    if response.stop_reason != "tool_use":
        return hand_to_human()

    results = []
    for block in response.content:
        if block.type == "tool_use":
            result = run_tool(block.name, block.input)
            log_tool_call(block.name, block.input, result)
            results.append(tool_result_for(block, result))

    messages.append(results)
```

Hay dos cosas que importan aquí.

Primero, **la ejecución de la herramienta ocurre en mi código**, no en el modelo. Eso es buena noticia: significa que yo controlo qué puede hacer la herramienta, qué devuelve y qué queda registrado.

Segundo, **el bucle necesita un límite duro**. Los agentes pueden dar vueltas en círculo. El ejercicio fija un tope de diez turnos y, cuando el bucle lo alcanza, se detiene y pasa el caso a una persona. Eso no es un fallo. Es el límite haciendo su trabajo.

Cada llamada a una herramienta, su entrada y su resultado se escriben también en un archivo de traza. El modelo no puede saltarse esa línea porque no es quien la escribe. La traza la crea el mismo código que ejecutó la herramienta.

## 3. La acción irreversible se queda en código fijo

La decisión de diseño más importante de todo el ejemplo no es el modelo. Es la herramienta que falta.

Para una reserva interrumpida, el agente puede consultar la reserva, buscar vuelos y proponer uno mejor. No puede volver a reservar el viaje. La función `rebook_trip` sencillamente no está en la lista de herramientas que el agente tiene permitido llamar. Eso es más fuerte que un prompt que diga "por favor no reserves sin preguntar".

En su lugar, el camino seguro funciona así.

1. El agente investiga y produce una **propuesta**, un número de vuelo y un motivo.
2. Código fijo comprueba la propuesta: ¿existe el vuelo, va por la ruta correcta y hay asientos suficientes?
3. El código construye la pregunta de confirmación a partir de los datos de la reserva, no del texto del modelo.
4. Una persona real debe escribir `yes`. Solo esa palabra exacta cuenta; una línea vacía o "maybe" significa no.
5. El código registra la aprobación **antes** de cambiar nada, después aplica el cambio y por último registra que ocurrió.

Fíjate en el orden. Primero se escribe la aprobación, luego ocurre el cambio y después se registra el cambio. Si el programa se cae a mitad de camino, el registro sigue mostrando qué se autorizó. Ese es el tipo de detalle que un prompt por sí solo nunca puede garantizar.

Hay una lección más amplia para quien construye sistemas con agentes: **decide qué acciones no deben fallar nunca y sácalas de las manos del modelo.** Deja que el modelo ayude en la parte abierta, buscar, leer, comparar y redactar, y coloca el paso delicado detrás de comprobaciones, una confirmación humana y un registro.

## 4. La auditabilidad es una propiedad del código, no del prompt

Una de las razones por las que seguía abriendo los archivos de traza y auditoría era para ver cómo el sistema se explicaba después de los hechos.

La traza responde a una pregunta, ¿qué hizo el agente? Qué herramienta llamó, con qué entrada, qué obtuvo y en qué turno.

El registro de auditoría responde a otra, ¿qué se decidió sobre la reserva? Quién aprobó, qué pregunta exacta vio, qué escribió y qué reserva cambió.

Ambos registros comparten un ID de ejecución. Eso permite partir de un cambio en una reserva y reconstruir hacia atrás todo lo que el agente vio antes de proponerlo.

Esta es la prueba práctica que aplico ahora a cualquier diseño con agentes: **si algo sale mal, ¿puedo reconstruir el camino a partir de registros escritos por código que yo controlo?** Si la respuesta depende de que el modelo recuerde lo que hizo, o de que alguien activó el nivel de log adecuado en un prompt, la respuesta es no.

## 5. Dónde corre el bucle también es una decisión de arquitectura

El ejercicio también te obliga a elegir *dónde* corre cada carga de trabajo. Una respuesta breve sobre equipaje con un objetivo de dos segundos no necesita una plataforma de agentes alojada. Una auditoría larga en segundo plano quizá sí. Una conversación con datos sensibles puede tener normas que descarten por completo un bucle gestionado.

Esa decisión no va de lo que se ve moderno. Va de control, datos y operaciones, quién es dueño del bucle, adónde van los datos y quién está de guardia cuando falla. Un bucle autoalojado significa que mi código posee los límites y los registros. Un bucle gestionado puede ser la respuesta correcta cuando la tarea dura mucho y ningún equipo de plataforma quiere operarla.

En la práctica, la elección se vuelve mucho más clara cuando puedo ver el bucle en el código. Por eso me resultó útil la versión en Python de este ejercicio: ningún framework ocultaba los pasos.

## 6. Lo que me enseñó correr un modelo local

Para seguir practicando sin gastar crédito de API, apunté el mismo cliente compatible con Anthropic a un endpoint local de Ollama y ejecuté el router con un modelo local.

Eso trajo su propia pequeña lección: el modelo es una pieza reemplazable, pero la arquitectura que lo rodea no. Tuve que configurar bien la URL base y pasar una clave ficticia que el cliente exigía. Una vez hecho eso, el mismo código llamó a un modelo distinto.

¿Un modelo local equivale a un modelo frontier de API? No, y no presentaría sus etiquetas como si vinieran de Claude. Pero justo ahí está el punto. La estructura del sistema, el router, el mapa de manejadores, el tope de turnos y la traza de auditoría, se mantuvo igual mientras el modelo cambiaba.

## Una lista corta antes de publicar un agente

- **Quién decide el siguiente paso.** Si es código, llámalo workflow. Si es el modelo, asegúrate de tener un tope de turnos y una forma de detenerlo.
- **Dónde se ejecutan las herramientas.** En tu código, con un registro escrito de cada llamada y cada resultado.
- **Qué acción es irreversible.** Mantenla fuera de la lista de herramientas del agente. Ponla detrás de una comprobación y una confirmación humana.
- **Qué contiene la línea de auditoría.** Quién aprobó, qué pregunta vio, qué escribió y un enlace a la ejecución.
- **Qué pasa ante una respuesta desconocida.** Por defecto, pasa a una persona, no a una suposición.
- **Puedes explicar el bucle a otra persona.** Si el framework lo esconde, lee hasta que puedas.

## Reflexión final

La IA es muy buena produciendo el código de un workflow o de un agente. Puede generar el bucle, los esquemas de herramientas, los casos de prueba y los comentarios. No voy a fingir lo contrario.

Pero las decisiones que hacen que un sistema sea confiable, dónde empieza y termina la autonomía, qué herramientas existen, qué debe confirmarse, qué debe registrarse y qué ocurre cuando el modelo se confunde, son decisiones de diseño. Vienen de entender el problema y leer el código con cuidado.

La IA puede escribir el agente. La persona sigue teniendo que decidir qué se le permite ser.

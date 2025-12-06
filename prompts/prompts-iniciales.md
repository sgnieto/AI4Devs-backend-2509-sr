# Prompts iniciales

## Extracción de documentación relevante del proyecto

Tras verificar la instalación correcta de artefactos, despliegue de base de datos y carga de seed (me daba errores y tuve que hacer ajustes), procedí a la generación de documentación relevante del proyecto que sirviera como guía para seguir el estilo del proyecto. El [prompt](../.cursor/prompts/extraer-doc-tecnica.md) no sirvió para obtener la información correcta y después tuve que refactorizar código.

## Generación de prompt para generación de los endpoints

Utilizando el texto del ejercicio, y utilizando la técnica de meta-prompting con distintas alternativas y comparación entre alternativas para generar el mejor prompt, generé el prompt definitivo para la elaboración del desarrollo.

Aquí está la [conversación](../.cursor/chat/optimizar_prompt_para_api_de_can.md) con la IA.

## Implementación de los endpoints 

Utilizando el prompt generado, realicé una primera iteración, que generó todos los elementos a la primera de forma correcta, pero que con discrepancias en la forma de desarrollarlo frente al código existente, porque el prompt de extracción de documentación no extrajo adecuadamente la información del proyecto. Posteriormente, con distintos prompts encadenados, fuimos desarrollando un plan de refactorización, para utilizar la misma filosofía, que se ejecutó sin problemas de forma segura.

Aquí está la [conversación](../.cursor/chat/implementar_gesti_n_de_aplicacio.md) con la IA.

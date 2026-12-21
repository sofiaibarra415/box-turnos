package com.sofiaibarra.turnos.classes;

import java.time.Instant;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ClassRequest(
        @NotBlank(message = "Ingresá el nombre de la clase")
        @Size(max = 60, message = "El nombre es demasiado largo")
        String name,

        @NotBlank(message = "Ingresá el coach")
        @Size(max = 60, message = "El nombre del coach es demasiado largo")
        String coach,

        @NotNull(message = "Elegí fecha y hora")
        Instant startsAt,

        @NotNull(message = "Ingresá la duración")
        @Min(value = 15, message = "La clase debe durar al menos 15 minutos")
        @Max(value = 240, message = "La clase puede durar hasta 240 minutos")
        Integer durationMinutes,

        @NotNull(message = "Ingresá el cupo")
        @Min(value = 1, message = "El cupo debe ser de al menos 1 persona")
        @Max(value = 100, message = "El cupo puede ser de hasta 100 personas")
        Integer capacity) {
}

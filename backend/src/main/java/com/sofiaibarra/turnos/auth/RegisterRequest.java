package com.sofiaibarra.turnos.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Ingresá tu nombre")
        @Size(max = 80, message = "El nombre es demasiado largo")
        String name,

        @NotBlank(message = "Ingresá tu email")
        @Email(message = "El email no es válido")
        @Size(max = 120, message = "El email es demasiado largo")
        String email,

        @NotBlank(message = "Ingresá una contraseña")
        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        String password) {
}

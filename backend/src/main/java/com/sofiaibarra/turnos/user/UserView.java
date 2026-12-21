package com.sofiaibarra.turnos.user;

public record UserView(Long id, String name, String email, Role role) {

    public static UserView of(User user) {
        return new UserView(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}

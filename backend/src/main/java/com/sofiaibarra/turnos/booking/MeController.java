package com.sofiaibarra.turnos.booking;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sofiaibarra.turnos.auth.CurrentUser;
import com.sofiaibarra.turnos.classes.ClassView;
import com.sofiaibarra.turnos.common.ApiException;
import com.sofiaibarra.turnos.user.UserRepository;
import com.sofiaibarra.turnos.user.UserView;

@RestController
@RequestMapping("/api/me")
public class MeController {

    private final UserRepository users;
    private final BookingService bookings;

    public MeController(UserRepository users, BookingService bookings) {
        this.users = users;
        this.bookings = bookings;
    }

    @GetMapping
    public UserView me(@AuthenticationPrincipal Jwt jwt) {
        return users.findById(CurrentUser.id(jwt))
                .map(UserView::of)
                .orElseThrow(() -> ApiException.unauthorized("Tu sesión ya no es válida, volvé a ingresar"));
    }

    @GetMapping("/bookings")
    public List<ClassView> myBookings(@AuthenticationPrincipal Jwt jwt) {
        return bookings.upcoming(CurrentUser.id(jwt));
    }
}

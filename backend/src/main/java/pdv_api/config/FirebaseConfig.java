package pdv_api.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Configuration;

import java.io.ByteArrayInputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Configuration
public class FirebaseConfig {

    @PostConstruct
    public void init() {
        try {
            if (!FirebaseApp.getApps().isEmpty()) {
                return;
            }

            String firebaseConfigJson = System.getenv("FIREBASE_CONFIG_JSON");
            InputStream serviceAccount;

            if (firebaseConfigJson != null && !firebaseConfigJson.isBlank()) {
                serviceAccount = new ByteArrayInputStream(
                        firebaseConfigJson.getBytes(StandardCharsets.UTF_8));
            } else {
                serviceAccount = new FileInputStream(
                        "src/main/resources/firebase-service-account.json");
            }

            try (InputStream stream = serviceAccount) {
                FirebaseOptions options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.fromStream(stream))
                        .build();

                FirebaseApp.initializeApp(options);
                System.out.println("Firebase inicializado com sucesso no Spring Boot!");
            }
        } catch (IOException e) {
            System.err.println("Aviso: Credenciais do Firebase não encontradas. A validação de tokens falhará.");
        }
    }
}
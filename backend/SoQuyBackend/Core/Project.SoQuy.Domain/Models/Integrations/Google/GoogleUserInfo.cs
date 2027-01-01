using System.Text.Json.Serialization;

namespace Project.SoQuy.Domain.Models.Integrations.Google
{
    /// <summary>
    /// Represents the user information returned by Google's API / Identity Token.
    /// </summary>
    public class GoogleUserInfo
    {
        /// <summary>
        /// The Issuer Identifier for the Issuer of the response (e.g., "https://accounts.google.com").
        /// </summary>
        [JsonPropertyName("iss")]
        public string? Iss { get; set; }

        /// <summary>
        /// The client_id of the authorized presenter.
        /// </summary>
        [JsonPropertyName("azp")]
        public string? Azp { get; set; }

        /// <summary>
        /// Identifies the audience that this ID token is intended for (usually the application's client_id).
        /// </summary>
        [JsonPropertyName("aud")]
        public string? Aud { get; set; }

        /// <summary>
        /// An identifier for the user, unique among all Google accounts and never reused.
        /// </summary>
        [JsonPropertyName("sub")]
        public string? Sub { get; set; }

        /// <summary>
        /// The user's email address.
        /// </summary>
        [JsonPropertyName("email")]
        public string? Email { get; set; }

        /// <summary>
        /// True if the user's e-mail address has been verified; otherwise false.
        /// Note: Type is string because it is returned as a string in the payload ("true" or "false").
        /// </summary>
        [JsonPropertyName("email_verified")]
        public string? EmailVerified { get; set; }

        /// <summary>
        /// The user's full name.
        /// </summary>
        [JsonPropertyName("name")]
        public string? Name { get; set; }

        /// <summary>
        /// The URL of the user's profile picture.
        /// </summary>
        [JsonPropertyName("picture")]
        public string? Picture { get; set; }

        /// <summary>
        /// The user's given name (first name).
        /// </summary>
        [JsonPropertyName("given_name")]
        public string? GivenName { get; set; }

        /// <summary>
        /// The user's family name (last name).
        /// </summary>
        [JsonPropertyName("family_name")]
        public string? FamilyName { get; set; }

        /// <summary>
        /// Issued At time, represented as the number of seconds since the Unix epoch.
        /// Note: Type is string to match the JSON response payload.
        /// </summary>
        [JsonPropertyName("iat")]
        public string? Iat { get; set; }

        /// <summary>
        /// Expiration time, represented as the number of seconds since the Unix epoch.
        /// Note: Type is string to match the JSON response payload.
        /// </summary>
        [JsonPropertyName("exp")]
        public string? Exp { get; set; }

        /// <summary>
        /// Algorithm used to sign the token (usually part of JWT Header, e.g., "RS256").
        /// </summary>
        [JsonPropertyName("alg")]
        public string? Alg { get; set; }

        /// <summary>
        /// Key ID used to identify the key that signed the JWT (usually part of JWT Header).
        /// </summary>
        [JsonPropertyName("kid")]
        public string? Kid { get; set; }

        /// <summary>
        /// Type of token (usually part of JWT Header, e.g., "JWT").
        /// </summary>
        [JsonPropertyName("typ")]
        public string? Typ { get; set; }
    }
}

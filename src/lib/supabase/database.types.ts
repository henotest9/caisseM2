export type UserRole = "membre" | "admin" | "cp";

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          role: UserRole;
          created_at: string;
          approuve: boolean;
        };
        Insert: {
          id?: string;
          email: string;
          name: string;
          role?: UserRole;
          created_at?: string;
          approuve?: boolean;
        };
        Update: {
          name?: string;
        };
        Relationships: [];
      };
      cotisations: {
        Row: {
          id: string;
          membre_id: string;
          montant: number;
          devise: "CDF" | "USD";
          date_depot: string;
          mois_concerne: string | null;
          enregistre_par: string;
          enregistre_le: string;
          enregistre_approuve_le: string | null;
          membre_approuve_par: string | null;
          membre_approuve_le: string | null;
          modifie_par: string | null;
          modifie_le: string | null;
        };
        Insert: {
          id?: string;
          membre_id: string;
          montant: number;
          devise: "CDF" | "USD";
          date_depot?: string;
          mois_concerne?: string | null;
          enregistre_par?: string;
          enregistre_le?: string;
        };
        Update: {
          montant?: number;
          devise?: "CDF" | "USD";
          date_depot?: string;
          mois_concerne?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      annuaire_membres: {
        Row: {
          id: string;
          nom: string;
          role: UserRole;
          date_inscription: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      is_admin_or_cp: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      est_administrateur: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      modifier_role_utilisateur: {
        Args: {
          p_utilisateur_id: string;
          p_nouveau_role: string;
        };
        Returns: undefined;
      };
      est_approuve: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      approuver_utilisateur: {
        Args: {
          p_utilisateur_id: string;
        };
        Returns: undefined;
      };
      approuver_cotisation: {
        Args: {
          p_cotisation_id: string;
        };
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

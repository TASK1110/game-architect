export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          language: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          language?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          language?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      projects: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          genre: string;
          core_experience: string;
          codename: string | null;
          pitch: string | null;
          target_audience: string | null;
          target_platforms: string[];
          world_story: string | null;
          status: Database["public"]["Enums"]["project_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          genre?: string;
          core_experience?: string;
          codename?: string | null;
          pitch?: string | null;
          target_audience?: string | null;
          target_platforms?: string[];
          world_story?: string | null;
          status?: Database["public"]["Enums"]["project_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          owner_id?: string;
          title?: string;
          genre?: string;
          core_experience?: string;
          codename?: string | null;
          pitch?: string | null;
          target_audience?: string | null;
          target_platforms?: string[];
          world_story?: string | null;
          status?: Database["public"]["Enums"]["project_status"];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      debug_issues: {
        Row: {
          id: string;
          project_id: string;
          specification_id: string | null;
          title: string;
          description: string;
          priority: Database["public"]["Enums"]["debug_issue_priority"];
          status: Database["public"]["Enums"]["debug_issue_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          specification_id?: string | null;
          title: string;
          description?: string;
          priority?: Database["public"]["Enums"]["debug_issue_priority"];
          status?: Database["public"]["Enums"]["debug_issue_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string;
          specification_id?: string | null;
          title?: string;
          description?: string;
          priority?: Database["public"]["Enums"]["debug_issue_priority"];
          status?: Database["public"]["Enums"]["debug_issue_status"];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "debug_issues_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "debug_issues_specification_id_fkey";
            columns: ["specification_id"];
            isOneToOne: false;
            referencedRelation: "specifications";
            referencedColumns: ["id"];
          }
        ];
      };
      scrapbook_notes: {
        Row: {
          id: string;
          project_id: string;
          promoted_specification_id: string | null;
          content: string;
          status: "draft" | "promoted";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          promoted_specification_id?: string | null;
          content: string;
          status?: "draft" | "promoted";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string;
          promoted_specification_id?: string | null;
          content?: string;
          status?: "draft" | "promoted";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "scrapbook_notes_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scrapbook_notes_promoted_specification_id_fkey";
            columns: ["promoted_specification_id"];
            isOneToOne: false;
            referencedRelation: "specifications";
            referencedColumns: ["id"];
          }
        ];
      };
      specifications: {
        Row: {
          id: string;
          project_id: string;
          title: string;
          category: string;
          description: string | null;
          content: string;
          logic_breakdown: Json;
          parameters: Json;
          rules: Json;
          dimensions: Json;
          status: Database["public"]["Enums"]["specification_status"];
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          title: string;
          category?: string;
          description?: string | null;
          content?: string;
          logic_breakdown?: Json;
          parameters?: Json;
          rules?: Json;
          dimensions?: Json;
          status?: Database["public"]["Enums"]["specification_status"];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string;
          title?: string;
          category?: string;
          description?: string | null;
          content?: string;
          logic_breakdown?: Json;
          parameters?: Json;
          rules?: Json;
          dimensions?: Json;
          status?: Database["public"]["Enums"]["specification_status"];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "specifications_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          }
        ];
      };
      tasks: {
        Row: {
          id: string;
          project_id: string;
          specification_id: string | null;
          title: string;
          description: string | null;
          due_date: string | null;
          priority: number;
          status: Database["public"]["Enums"]["task_status"];
          labels: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          specification_id?: string | null;
          title: string;
          description?: string | null;
          due_date?: string | null;
          priority?: number;
          status?: Database["public"]["Enums"]["task_status"];
          labels?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string;
          specification_id?: string | null;
          title?: string;
          description?: string | null;
          due_date?: string | null;
          priority?: number;
          status?: Database["public"]["Enums"]["task_status"];
          labels?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_specification_id_fkey";
            columns: ["specification_id"];
            isOneToOne: false;
            referencedRelation: "specifications";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      delete_current_user: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
    };
    Enums: {
      debug_issue_priority: "low" | "mid" | "high";
      debug_issue_status: "backlog" | "investigating" | "fixed";
      project_status:
        | "concept"
        | "prototype"
        | "production"
        | "released"
        | "archived";
      specification_status: "draft" | "review" | "approved" | "deprecated";
      task_status:
        | "backlog"
        | "todo"
        | "in_progress"
        | "blocked"
        | "done"
        | "cancelled";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type ProjectInsert = Database["public"]["Tables"]["projects"]["Insert"];
export type ProjectUpdate = Database["public"]["Tables"]["projects"]["Update"];

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export type Specification =
  Database["public"]["Tables"]["specifications"]["Row"];
export type SpecificationInsert =
  Database["public"]["Tables"]["specifications"]["Insert"];
export type SpecificationUpdate =
  Database["public"]["Tables"]["specifications"]["Update"];

export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type TaskInsert = Database["public"]["Tables"]["tasks"]["Insert"];
export type TaskUpdate = Database["public"]["Tables"]["tasks"]["Update"];

export type ProjectStatus = Database["public"]["Enums"]["project_status"];
export type SpecificationStatus =
  Database["public"]["Enums"]["specification_status"];
export type TaskStatus = Database["public"]["Enums"]["task_status"];

export type DebugIssue = Database["public"]["Tables"]["debug_issues"]["Row"];
export type DebugIssueInsert =
  Database["public"]["Tables"]["debug_issues"]["Insert"];
export type DebugIssueUpdate =
  Database["public"]["Tables"]["debug_issues"]["Update"];
export type DebugIssuePriority =
  Database["public"]["Enums"]["debug_issue_priority"];
export type DebugIssueStatus = Database["public"]["Enums"]["debug_issue_status"];

export type ScrapbookNote =
  Database["public"]["Tables"]["scrapbook_notes"]["Row"];
export type ScrapbookNoteInsert =
  Database["public"]["Tables"]["scrapbook_notes"]["Insert"];
export type ScrapbookNoteUpdate =
  Database["public"]["Tables"]["scrapbook_notes"]["Update"];

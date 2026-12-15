import java.awt.*;
import java.awt.font.*;
import java.awt.geom.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.List;

/**
 * Generates an animated, self-playing 3D Chess SVG featuring Paul Morphy's
 * Opera Game (Paris, 1858) all the way from opening move 1. e4 to 17. Rd8# Checkmate,
 * rendered on a true 3D perspective board with custom sculpted 3D geometric pieces.
 */
public class ChessMatchGenerator {

    static final String OUT_PATH = "c:\\Users\\sailo\\OneDrive\\Desktop\\sailokeshnalabothu\\assets\\chess-game.svg";
    static final String FONT_MONO = "'JetBrains Mono', 'Cascadia Code', 'Fira Code', 'SF Mono', 'Courier New', monospace";
    static final String FONT_SANS = "'Bahnschrift', 'Inter', 'SF Pro Display', 'Avenir Next', sans-serif";

    // Timing constants: 33 half-moves + 4.8s checkmate hold
    static final int PLIES = 33;
    static final double PLY_DUR = 0.92;
    static final double MOVE_DUR = 0.42;
    static final double HOLD_DUR = 4.64;
    static final double TOTAL_DUR = PLIES * PLY_DUR + HOLD_DUR; // 35.0s exact loop

    // 3D Camera parameters for the chessboard
    static final double CX = 286.0;
    static final double CY = 248.0;
    static final double FOV = 540.0;
    static final double CAM_DIST = 600.0;
    static final double PITCH = Math.toRadians(52.0);
    static final double TILE_SIZE = 52.0;

    enum ColorSide { WHITE, BLACK }
    enum PieceType { KING, QUEEN, ROOK, BISHOP, KNIGHT, PAWN }

    static class Keyframe {
        final double time;
        final int file, rank; // file 0..7 (a..h), rank 0..7 (1..8)
        final boolean visible;
        final boolean hop;
        Keyframe(double t, int f, int r, boolean vis, boolean hop) {
            this.time = t; this.file = f; this.rank = r; this.visible = vis; this.hop = hop;
        }
    }

    static class Piece {
        final String id;
        final ColorSide side;
        final PieceType type;
        int file, rank;
        boolean alive = true;
        final List<Keyframe> frames = new ArrayList<>();

        Piece(String id, ColorSide side, PieceType type, int file, int rank) {
            this.id = id; this.side = side; this.type = type; this.file = file; this.rank = rank;
            frames.add(new Keyframe(0.0, file, rank, true, false));
        }
    }

    static class MoveRecord {
        final int ply; // 1..33
        final String san;
        final String tag;
        final int ff, fr, tf, tr;
        final int capF, capR;
        final boolean isCheck, isMate, isCastleQueenSide;
        final Piece movedPiece;
        final Piece capturedPiece;

        MoveRecord(int ply, String san, String tag, int ff, int fr, int tf, int tr,
                   Piece moved, Piece cap, boolean chk, boolean mate, boolean castleQ) {
            this.ply = ply; this.san = san; this.tag = tag;
            this.ff = ff; this.fr = fr; this.tf = tf; this.tr = tr;
            this.movedPiece = moved; this.capturedPiece = cap;
            this.capF = cap != null ? cap.file : -1;
            this.capR = cap != null ? cap.rank : -1;
            this.isCheck = chk; this.isMate = mate; this.isCastleQueenSide = castleQ;
        }
    }

    // 3D perspective projection for board grid coordinates (u in [0..8], v in [0..8] where u=0 is 'a', v=0 is rank 8)
    static double[] projectBoard(double u, double v, double yLift) {
        double wx = (u - 4.0) * TILE_SIZE;
        double wz = (4.0 - v) * TILE_SIZE; // v=0 (rank 8) -> +208 (far); v=8 (rank 1) -> -208 (near)
        double sy = Math.sin(PITCH), cy = Math.cos(PITCH);
        double ry = yLift * cy + wz * sy;
        double rz = -yLift * sy + wz * cy;
        double zOff = Math.max(80.0, CAM_DIST + rz);
        double scale = FOV / zOff;
        return new double[]{ CX + wx * scale, CY - ry * scale, scale };
    }

    static double[] projectSquareCenter(int file, int rank) {
        double u = file + 0.5;
        double v = (7 - rank) + 0.5; // rank 7 (8th) -> v=0.5, rank 0 (1st) -> v=7.5
        return projectBoard(u, v, 0.0);
    }

    static String f1(double v) { return String.format(Locale.US, "%.1f", v); }
    static String f3(double v) { return String.format(Locale.US, "%.3f", v); }

    // ==================== CHESS STATE MACHINE & MATCH SCRIPT ====================
    static class MatchState {
        final Piece[][] board = new Piece[8][8];
        final List<Piece> allPieces = new ArrayList<>();
        final List<MoveRecord> moves = new ArrayList<>();

        MatchState() {
            setupInitialBoard();
            playMorphyOperaGame();
        }

        void place(String id, ColorSide s, PieceType t, int f, int r) {
            Piece p = new Piece(id, s, t, f, r);
            board[f][r] = p;
            allPieces.add(p);
        }

        void setupInitialBoard() {
            PieceType[] order = {
                PieceType.ROOK, PieceType.KNIGHT, PieceType.BISHOP, PieceType.QUEEN,
                PieceType.KING, PieceType.BISHOP, PieceType.KNIGHT, PieceType.ROOK
            };
            String[] names = {"Ra", "Nb", "Bc", "Q", "K", "Bf", "Ng", "Rh"};
            // Draw order: Black back rank -> Black pawns -> White pawns -> White back rank
            for (int f = 0; f < 8; f++) place("b_" + names[f], ColorSide.BLACK, order[f], f, 7);
            for (int f = 0; f < 8; f++) place("b_p" + (char)('a' + f), ColorSide.BLACK, PieceType.PAWN, f, 6);
            for (int f = 0; f < 8; f++) place("w_p" + (char)('a' + f), ColorSide.WHITE, PieceType.PAWN, f, 1);
            for (int f = 0; f < 8; f++) place("w_" + names[f], ColorSide.WHITE, order[f], f, 0);
        }

        int[] sq(String alg) {
            return new int[]{ alg.charAt(0) - 'a', alg.charAt(1) - '1' };
        }

        void move(int ply, String san, String tag, String fromSq, String toSq, boolean chk, boolean mate) {
            int[] f = sq(fromSq), t = sq(toSq);
            Piece p = board[f[0]][f[1]];
            if (p == null) throw new IllegalStateException("No piece on " + fromSq + " for move " + san);
            Piece cap = board[t[0]][t[1]];

            double tStart = (ply - 1) * PLY_DUR;
            double tEnd = tStart + MOVE_DUR;
            boolean hop = (p.type == PieceType.KNIGHT || cap != null);

            p.frames.add(new Keyframe(tStart, p.file, p.rank, true, false));
            if (hop) {
                p.frames.add(new Keyframe((tStart + tEnd) * 0.5, (p.file + t[0]) / 2, (p.rank + t[1]) / 2, true, true));
            }
            p.file = t[0]; p.rank = t[1];
            p.frames.add(new Keyframe(tEnd, p.file, p.rank, true, false));

            if (cap != null) {
                cap.alive = false;
                cap.frames.add(new Keyframe(tEnd - 0.04, cap.file, cap.rank, true, false));
                cap.frames.add(new Keyframe(tEnd, cap.file, cap.rank, false, false));
                board[t[0]][t[1]] = null;
            }
            board[f[0]][f[1]] = null;
            board[t[0]][t[1]] = p;

            moves.add(new MoveRecord(ply, san, tag, f[0], f[1], t[0], t[1], p, cap, chk, mate, false));
        }

        void castleWhiteQueenSide(int ply) {
            Piece king = board[4][0];
            Piece rook = board[0][0];
            if (king == null || rook == null || king.type != PieceType.KING || rook.type != PieceType.ROOK) {
                throw new IllegalStateException("Invalid O-O-O state");
            }
            double tStart = (ply - 1) * PLY_DUR;
            double tEnd = tStart + MOVE_DUR;

            king.frames.add(new Keyframe(tStart, king.file, king.rank, true, false));
            king.file = 2; king.rank = 0;
            king.frames.add(new Keyframe(tEnd, 2, 0, true, false));

            rook.frames.add(new Keyframe(tStart, rook.file, rook.rank, true, false));
            rook.file = 3; rook.rank = 0;
            rook.frames.add(new Keyframe((tStart + tEnd) * 0.5, 1, 0, true, true));
            rook.frames.add(new Keyframe(tEnd, 3, 0, true, false));

            board[4][0] = null; board[0][0] = null;
            board[2][0] = king; board[3][0] = rook;

            moves.add(new MoveRecord(ply, "12. O-O-O", "QUEENSIDE CASTLE", 4, 0, 2, 0, king, null, false, false, true));
        }

        void playMorphyOperaGame() {
            move(1,  "1. e4",       "OPENING",         "e2", "e4", false, false);
            move(2,  "1... e5",     "SYMMETRIC",       "e7", "e5", false, false);
            move(3,  "2. Nf3",      "DEVELOP KNIGHT",  "g1", "f3", false, false);
            move(4,  "2... d6",     "PHILIDOR DEF",    "d7", "d6", false, false);
            move(5,  "3. d4",       "CENTER BREAK",    "d2", "d4", false, false);
            move(6,  "3... Bg4",    "PIN KNIGHT",      "c8", "g4", false, false);
            move(7,  "4. dxe5",     "CAPTURE",         "d4", "e5", false, false);
            move(8,  "4... Bxf3",   "CAPTURE",         "g4", "f3", false, false);
            move(9,  "5. Qxf3",     "RECAPTURE",       "d1", "f3", false, false);
            move(10, "5... dxe5",   "RECAPTURE",       "d6", "e5", false, false);
            move(11, "6. Bc4",      "EYE F7 WEAKNESS", "f1", "c4", false, false);
            move(12, "6... Nf6",    "DEVELOP",         "g8", "f6", false, false);
            move(13, "7. Qb3",      "DOUBLE ATTACK",   "f3", "b3", false, false);
            move(14, "7... Qe7",    "DEFEND F7",       "d8", "e7", false, false);
            move(15, "8. Nc3",      "TEMPO",           "b1", "c3", false, false);
            move(16, "8... c6",     "BLUNT QUEEN",     "c7", "c6", false, false);
            move(17, "9. Bg5",      "PIN KNIGHT",      "c1", "g5", false, false);
            move(18, "9... b5",     "PUSH BISHOP",     "b7", "b5", false, false);
            move(19, "10. Nxb5!",   "KNIGHT SAC!",     "c3", "b5", false, false);
            move(20, "10... cxb5",  "ACCEPT SAC",      "c6", "b5", false, false);
            move(21, "11. Bxb5+",   "CHECK!",          "c4", "b5", true,  false);
            move(22, "11... Nbd7",  "BLOCK CHECK",     "b8", "d7", false, false);
            castleWhiteQueenSide(23);
            move(24, "12... Rd8",   "CONTEST D-FILE",  "a8", "d8", false, false);
            move(25, "13. Rxd7!!",  "EXCHANGE SAC!",   "d1", "d7", false, false);
            move(26, "13... Rxd7",  "RECAPTURE",       "d8", "d7", false, false);
            move(27, "14. Rd1",     "RELOAD D-FILE",   "h1", "d1", false, false);
            move(28, "14... Qe6",   "SEEK TRADE",      "e7", "e6", false, false);
            move(29, "15. Bxd7+",   "CHECK!",          "b5", "d7", true,  false);
            move(30, "15... Nxd7",  "FORCED CAPTURE",  "f6", "d7", false, false);
            move(31, "16. Qb8+!!",  "QUEEN SACRIFICE!", "b3", "b8", true, false);
            move(32, "16... Nxb8",  "FORCED CAPTURE",  "d7", "b8", false, false);
            move(33, "17. Rd8#",    "CHECKMATE! 1-0",  "d1", "d8", true,  true);

            // Verify final checkmate state: White Rook on d8, White Bishop on g5, Black King on e8
            if (board[3][7] == null || board[3][7].type != PieceType.ROOK || board[3][7].side != ColorSide.WHITE) {
                throw new IllegalStateException("Expected White Rook on d8!");
            }
            if (board[6][4] == null || board[6][4].type != PieceType.BISHOP || board[6][4].side != ColorSide.WHITE) {
                throw new IllegalStateException("Expected White Bishop on g5!");
            }
            if (board[4][7] == null || board[4][7].type != PieceType.KING || board[4][7].side != ColorSide.BLACK) {
                throw new IllegalStateException("Expected Black King on e8!");
            }
        }
    }

    // ==================== UNIQUE 3D SCULPTED CHESS PIECE DEFINITIONS ====================
    /**
     * Defines bespoke 3D sculptural crystalline/architectural pieces centered at (0, 0) base.
     * Uses multi-faceted directional lighting + glowing accent cores so White & Black look truly unique.
     */
    static String buildPieceDefs() {
        StringBuilder defs = new StringBuilder();
        for (ColorSide side : ColorSide.values()) {
            boolean isW = (side == ColorSide.WHITE);
            String pfx = isW ? "w_" : "b_";
            String lit   = isW ? "#F8FAFC" : "#4338CA";
            String mid   = isW ? "#BAE6FD" : "#1E1B4B";
            String dark  = isW ? "#0369A1" : "#090D16";
            String rim   = isW ? "#38BDF8" : "#A855F7";
            String glow  = isW ? "#E0F2FE" : "#C084FC";

            // 1. PAWN: 3D Octagonal Crystal Pedestal + Tapered Fluted Spire + Levitating Energy Orb
            defs.append("<g id=\"").append(pfx).append("PAWN\">")
                .append("<ellipse cx=\"0\" cy=\"2\" rx=\"13\" ry=\"6.5\" fill=\"#020617\" fill-opacity=\"0.55\"/>")
                // Stepped 3D base
                .append("<polygon points=\"-12,0 0,4.5 12,0 0,-4.5\" fill=\"").append(mid).append("\" stroke=\"").append(rim).append("\" stroke-width=\"0.8\"/>")
                .append("<polygon points=\"-12,0 0,4.5 0,8 -12,3.5\" fill=\"").append(mid).append("\" stroke=\"").append(dark).append("\" stroke-width=\"0.6\"/>")
                .append("<polygon points=\"0,4.5 12,0 12,3.5 0,8\" fill=\"").append(dark).append("\"/>")
                // Faceted tapered shaft
                .append("<polygon points=\"-8,-1 0,2 -2,-18 -6,-16\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"0,2 8,-1 6,-16 2,-18\" fill=\"").append(dark).append("\"/>")
                .append("<polygon points=\"-2,-18 2,-18 0,2\" fill=\"").append(mid).append("\"/>")
                // Floating crown crystal diamond
                .append("<polygon points=\"0,-32 -7,-25 0,-22\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"0,-32 7,-25 0,-22\" fill=\"").append(rim).append("\"/>")
                .append("<polygon points=\"0,-22 -7,-25 0,-19 7,-25\" fill=\"").append(dark).append("\"/>")
                .append("<circle cx=\"0\" cy=\"-25\" r=\"2.2\" fill=\"").append(glow).append("\"/>")
                .append("</g>");

            // 2. ROOK: Heavy 3D Architectural Keep with 4 Extruded Crenellations & Glowing Core Slit
            defs.append("<g id=\"").append(pfx).append("ROOK\">")
                .append("<ellipse cx=\"0\" cy=\"2\" rx=\"15\" ry=\"7.5\" fill=\"#020617\" fill-opacity=\"0.6\"/>")
                .append("<polygon points=\"-14,0 0,5 0,9 -14,4\" fill=\"").append(mid).append("\"/>")
                .append("<polygon points=\"0,5 14,0 14,4 0,9\" fill=\"").append(dark).append("\"/>")
                // Main bastion body
                .append("<polygon points=\"-11,0 0,4 0,-25 -10,-28\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"0,4 11,0 10,-28 0,-25\" fill=\"").append(dark).append("\"/>")
                // Glowing core slit
                .append("<polygon points=\"-2,-4 2,-4 2,-20 -2,-20\" fill=\"").append(rim).append("\" fill-opacity=\"0.85\"/>")
                // 3D Battlements / Crenellations
                .append("<polygon points=\"-12,-28 -7,-26 -7,-35 -12,-37\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"-3,-25 3,-25 3,-34 -3,-34\" fill=\"").append(glow).append("\"/>")
                .append("<polygon points=\"7,-26 12,-28 12,-37 7,-35\" fill=\"").append(rim).append("\"/>")
                .append("<polygon points=\"-12,-37 0,-32 12,-37 0,-41\" fill=\"none\" stroke=\"").append(rim).append("\" stroke-width=\"0.9\"/>")
                .append("</g>");

            // 3. KNIGHT: Sculpted Low-Poly 3D Armored Charger Head & Crested Mane
            defs.append("<g id=\"").append(pfx).append("KNIGHT\">")
                .append("<ellipse cx=\"0\" cy=\"2\" rx=\"15\" ry=\"7.5\" fill=\"#020617\" fill-opacity=\"0.6\"/>")
                .append("<polygon points=\"-14,0 0,5 0,9 -14,4\" fill=\"").append(mid).append("\"/>")
                .append("<polygon points=\"0,5 14,0 14,4 0,9\" fill=\"").append(dark).append("\"/>")
                // Arched armored neck & faceted mane
                .append("<polygon points=\"-10,1 -3,-28 -11,-24 -12,-6\" fill=\"").append(dark).append("\"/>")
                .append("<polygon points=\"-10,1 6,2 4,-18 -3,-28\" fill=\"").append(mid).append("\"/>")
                .append("<polygon points=\"-3,-28 4,-18 14,-22 5,-35\" fill=\"").append(lit).append("\"/>")
                // Sculpted angular snout & ear crest
                .append("<polygon points=\"4,-18 14,-22 12,-14 2,-13\" fill=\"").append(rim).append("\"/>")
                .append("<polygon points=\"-3,-28 5,-35 2,-43 -4,-35\" fill=\"").append(glow).append("\"/>")
                .append("<polygon points=\"-11,-24 -3,-28 -7,-37 -12,-30\" fill=\"").append(rim).append("\" fill-opacity=\"0.75\"/>")
                // Glowing eye facet
                .append("<circle cx=\"6.5\" cy=\"-24.5\" r=\"1.9\" fill=\"").append(glow).append("\"/>")
                .append("</g>");

            // 4. BISHOP: Sleek 3D Split-Miter Spire with Diagonal Glow Cleft & Diamond Tip
            defs.append("<g id=\"").append(pfx).append("BISHOP\">")
                .append("<ellipse cx=\"0\" cy=\"2\" rx=\"14\" ry=\"7\" fill=\"#020617\" fill-opacity=\"0.6\"/>")
                .append("<polygon points=\"-13,0 0,5 0,9 -13,4\" fill=\"").append(mid).append("\"/>")
                .append("<polygon points=\"0,5 13,0 13,4 0,9\" fill=\"").append(dark).append("\"/>")
                // Left lit prism wing & right shaded wing split by diagonal miter cleft
                .append("<polygon points=\"-9,0 0,3 0,-28 -7,-18\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"0,3 9,0 8,-15 2,-19\" fill=\"").append(dark).append("\"/>")
                .append("<polygon points=\"0,-28 7,-23 2,-19 0,-22\" fill=\"").append(rim).append("\"/>")
                // Diagonal glowing miter energy slash
                .append("<line x1=\"-1\" y1=\"-23\" x2=\"8\" y2=\"-16\" stroke=\"").append(glow).append("\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>")
                // Diamond apex finial
                .append("<polygon points=\"0,-43 -4.5,-35 0,-30 4.5,-35\" fill=\"").append(glow).append("\" stroke=\"").append(rim).append("\" stroke-width=\"0.8\"/>")
                .append("</g>");

            // 5. QUEEN: Fluted Imperial Spire + 5-Point 3D Crown + Floating Halo Ring
            defs.append("<g id=\"").append(pfx).append("QUEEN\">")
                .append("<ellipse cx=\"0\" cy=\"2\" rx=\"16\" ry=\"8\" fill=\"#020617\" fill-opacity=\"0.65\"/>")
                .append("<polygon points=\"-15,0 0,5.5 0,10 -15,4.5\" fill=\"").append(mid).append("\"/>")
                .append("<polygon points=\"0,5.5 15,0 15,4.5 0,10\" fill=\"").append(dark).append("\"/>")
                // Hourglass fluted spire
                .append("<polygon points=\"-11,0 0,4 -4,-22 -9,-26\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"0,4 11,0 9,-26 4,-22\" fill=\"").append(dark).append("\"/>")
                .append("<polygon points=\"-4,-22 4,-22 0,4\" fill=\"").append(mid).append("\"/>")
                // 3D Crown Spires
                .append("<polygon points=\"-12,-28 -7,-25 -9,-38\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"-5,-26 0,-25 -4,-41\" fill=\"").append(glow).append("\"/>")
                .append("<polygon points=\"0,-25 5,-26 4,-41\" fill=\"").append(rim).append("\"/>")
                .append("<polygon points=\"7,-25 12,-28 9,-38\" fill=\"").append(dark).append("\"/>")
                // Floating orbital halo ring + top gem
                .append("<ellipse cx=\"0\" cy=\"-43\" rx=\"9\" ry=\"3\" fill=\"none\" stroke=\"").append(glow).append("\" stroke-width=\"1.2\"/>")
                .append("<polygon points=\"0,-48 -3,-43 0,-38 3,-43\" fill=\"").append(glow).append("\"/>")
                .append("</g>");

            // 6. KING: Sovereign Monolith + Broad Collar + Glowing 3D Sovereign Cross
            defs.append("<g id=\"").append(pfx).append("KING\">")
                .append("<ellipse cx=\"0\" cy=\"2\" rx=\"17\" ry=\"8.5\" fill=\"#020617\" fill-opacity=\"0.68\"/>")
                .append("<polygon points=\"-16,0 0,6 0,10.5 -16,4.5\" fill=\"").append(mid).append("\"/>")
                .append("<polygon points=\"0,6 16,0 16,4.5 0,10.5\" fill=\"").append(dark).append("\"/>")
                // Tall monolithic spire
                .append("<polygon points=\"-12,0 0,4.5 0,-30 -11,-28\" fill=\"").append(lit).append("\"/>")
                .append("<polygon points=\"0,4.5 12,0 11,-28 0,-30\" fill=\"").append(dark).append("\"/>")
                .append("<polygon points=\"-13,-28 0,-24 13,-28 0,-32\" fill=\"").append(rim).append("\"/>")
                // Crowned Sovereign Cross
                .append("<rect x=\"-2.4\" y=\"-48\" width=\"4.8\" height=\"18\" rx=\"1\" fill=\"").append(glow).append("\"/>")
                .append("<rect x=\"-8\" y=\"-43\" width=\"16\" height=\"4.5\" rx=\"1\" fill=\"").append(glow).append("\" stroke=\"").append(rim).append("\" stroke-width=\"0.7\"/>")
                .append("<circle cx=\"0\" cy=\"-40.8\" r=\"2\" fill=\"").append(isW ? "#0EA5E9" : "#F59E0B").append("\"/>")
                .append("</g>");
        }
        return defs.toString();
    }

    static String tilePolygon(int file, int rank) {
        int v = 7 - rank;
        double[] p0 = projectBoard(file, v, 0);
        double[] p1 = projectBoard(file + 1, v, 0);
        double[] p2 = projectBoard(file + 1, v + 1, 0);
        double[] p3 = projectBoard(file, v + 1, 0);
        return f1(p0[0]) + "," + f1(p0[1]) + " " + f1(p1[0]) + "," + f1(p1[1]) + " "
             + f1(p2[0]) + "," + f1(p2[1]) + " " + f1(p3[0]) + "," + f1(p3[1]);
    }

    // ==================== RENDER FULL ANIMATED 3D CHESS SVG ====================
    static void generateChessSvg(MatchState match) throws Exception {
        StringBuilder s = new StringBuilder();
        s.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        s.append("<svg xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" viewBox=\"0 0 960 440\" width=\"100%\" height=\"100%\">");
        s.append("<defs>");
        s.append("<linearGradient id=\"bg\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\"><stop offset=\"0%\" stop-color=\"#050811\"/><stop offset=\"100%\" stop-color=\"#0C1322\"/></linearGradient>");
        s.append("<radialGradient id=\"boardGlow\" cx=\"30%\" cy=\"54%\" r=\"38%\"><stop offset=\"0%\" stop-color=\"#38BDF8\" stop-opacity=\"0.12\"/><stop offset=\"100%\" stop-color=\"#38BDF8\" stop-opacity=\"0\"/></radialGradient>");
        s.append("<clipPath id=\"mainClip\"><rect width=\"960\" height=\"440\" rx=\"16\"/></clipPath>");
        s.append(buildPieceDefs());
        s.append("</defs>");

        s.append("<g clip-path=\"url(#mainClip)\">");
        s.append("<rect width=\"960\" height=\"440\" fill=\"url(#bg)\"/>");
        s.append("<rect width=\"960\" height=\"440\" fill=\"url(#boardGlow)\"/>");

        // 3D Extruded Board Base Rim (front & depth slab)
        double[] cBL = projectBoard(0, 8, 0);
        double[] cBR = projectBoard(8, 8, 0);
        double[] cTR = projectBoard(8, 0, 0);
        double[] cTL = projectBoard(0, 0, 0);
        double[] padTL = projectBoard(-0.35, -0.35, 0);
        double[] padTR = projectBoard(8.35, -0.35, 0);
        double[] padBR = projectBoard(8.35, 8.35, 0);
        double[] padBL = projectBoard(-0.35, 8.35, 0);

        // Front 3D thickness slab
        s.append(String.format(Locale.US,
            "<polygon points=\"%.1f,%.1f %.1f,%.1f %.1f,%.1f %.1f,%.1f\" fill=\"#080E1A\" stroke=\"#1E293B\" stroke-width=\"1.2\"/>",
            padBL[0], padBL[1], padBR[0], padBR[1], padBR[0], padBR[1] + 16, padBL[0], padBL[1] + 16));
        s.append(String.format(Locale.US,
            "<polygon points=\"%.1f,%.1f %.1f,%.1f %.1f,%.1f %.1f,%.1f\" fill=\"#0F172A\" stroke=\"#334155\" stroke-width=\"1.2\"/>",
            padTL[0], padTL[1], padTR[0], padTR[1], padBR[0], padBR[1], padBL[0], padBL[1]));

        // 64 Perspective Squares
        for (int rank = 7; rank >= 0; rank--) {
            for (int file = 0; file < 8; file++) {
                boolean isLight = (file + rank) % 2 == 1;
                String sqCol = isLight ? "#1E2D45" : "#0B1320";
                s.append("<polygon points=\"").append(tilePolygon(file, rank)).append("\" fill=\"").append(sqCol)
                 .append("\" stroke=\"#24354F\" stroke-width=\"0.5\"/>");
            }
        }

        // File labels a-h along front edge
        for (int file = 0; file < 8; file++) {
            double[] p = projectBoard(file + 0.5, 8.22, 0);
            s.append(String.format(Locale.US,
                "<text x=\"%.1f\" y=\"%.1f\" text-anchor=\"middle\" font-family=\"%s\" font-size=\"9.5\" font-weight=\"700\" fill=\"#64748B\">%c</text>",
                p[0], p[1] + 2, FONT_MONO, (char)('a' + file)));
        }

        // Animated active move square highlights (from + to glow)
        String durStr = f1(TOTAL_DUR) + "s";
        for (MoveRecord m : match.moves) {
            double tStart = (m.ply - 1) * PLY_DUR;
            double tEnd = (m.ply < PLIES) ? m.ply * PLY_DUR : TOTAL_DUR;
            String opVals = (m.ply == 1)
                ? String.format(Locale.US, "1; 1; 0; 0")
                : String.format(Locale.US, "0; 0; 1; 1; 0; 0");
            String kt = (m.ply == 1)
                ? String.format(Locale.US, "0; %.4f; %.4f; 1", tEnd / TOTAL_DUR - 0.001, tEnd / TOTAL_DUR)
                : String.format(Locale.US, "0; %.4f; %.4f; %.4f; %.4f; 1",
                    (tStart / TOTAL_DUR) - 0.001, tStart / TOTAL_DUR,
                    Math.min(0.998, (tEnd / TOTAL_DUR) - 0.001), Math.min(0.999, tEnd / TOTAL_DUR));
            if (m.ply == PLIES) {
                kt = String.format(Locale.US, "0; %.4f; %.4f; 1", (tStart / TOTAL_DUR) - 0.001, tStart / TOTAL_DUR);
                opVals = "0; 0; 1; 1";
            }
            String hlCol = m.movedPiece.side == ColorSide.WHITE ? "#38BDF8" : "#A855F7";
            if (m.isMate) hlCol = "#EF4444";

            s.append("<polygon points=\"").append(tilePolygon(m.ff, m.fr)).append("\" fill=\"").append(hlCol)
             .append("\" fill-opacity=\"0.22\" stroke=\"").append(hlCol).append("\" stroke-width=\"1.2\" opacity=\"0\">")
             .append("<animate attributeName=\"opacity\" values=\"").append(opVals).append("\" keyTimes=\"").append(kt)
             .append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/></polygon>");
            s.append("<polygon points=\"").append(tilePolygon(m.tf, m.tr)).append("\" fill=\"").append(hlCol)
             .append("\" fill-opacity=\"0.34\" stroke=\"").append(hlCol).append("\" stroke-width=\"1.5\" opacity=\"0\">")
             .append("<animate attributeName=\"opacity\" values=\"").append(opVals).append("\" keyTimes=\"").append(kt)
             .append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/></polygon>");
        }

        // Checkmate e8 pulsing square + tactical checkmate laser lines (Rd8 -> Ke8 & Bg5 -> d8/e7)
        double tMateStart = (PLIES - 1) * PLY_DUR + MOVE_DUR;
        double kMate = tMateStart / TOTAL_DUR;
        String mateKt = String.format(Locale.US, "0; %.4f; %.4f; 1", kMate - 0.001, kMate);
        s.append("<polygon points=\"").append(tilePolygon(4, 7)).append("\" fill=\"#EF4444\" fill-opacity=\"0.42\" stroke=\"#EF4444\" stroke-width=\"2\" opacity=\"0\">")
         .append("<animate attributeName=\"opacity\" values=\"0; 0; 1; 1\" keyTimes=\"").append(mateKt)
         .append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/></polygon>");

        double[] d8c = projectSquareCenter(3, 7);
        double[] e8c = projectSquareCenter(4, 7);
        double[] g5c = projectSquareCenter(6, 4);
        s.append(String.format(Locale.US,
            "<line x1=\"%.1f\" y1=\"%.1f\" x2=\"%.1f\" y2=\"%.1f\" stroke=\"#EF4444\" stroke-width=\"2.4\" stroke-dasharray=\"4 3\" opacity=\"0\">"
            + "<animate attributeName=\"opacity\" values=\"0; 0; 0.9; 0.9\" keyTimes=\"%s\" calcMode=\"discrete\" dur=\"%s\" repeatCount=\"indefinite\"/></line>",
            d8c[0], d8c[1] - 12, e8c[0], e8c[1] - 12, mateKt, durStr));
        s.append(String.format(Locale.US,
            "<line x1=\"%.1f\" y1=\"%.1f\" x2=\"%.1f\" y2=\"%.1f\" stroke=\"#38BDF8\" stroke-width=\"1.8\" stroke-dasharray=\"4 4\" opacity=\"0\">"
            + "<animate attributeName=\"opacity\" values=\"0; 0; 0.75; 0.75\" keyTimes=\"%s\" calcMode=\"discrete\" dur=\"%s\" repeatCount=\"indefinite\"/></line>",
            g5c[0], g5c[1] - 14, d8c[0], d8c[1] - 12, mateKt, durStr));

        // Reference perspective scale at center of board
        double refScale = projectSquareCenter(3, 3)[2];

        // Render all 32 Sculpted 3D Pieces with Exact Keyframe Trajectories
        for (Piece p : match.allPieces) {
            StringBuilder txVals = new StringBuilder();
            StringBuilder scVals = new StringBuilder();
            StringBuilder ktVals = new StringBuilder();
            StringBuilder opVals = new StringBuilder();

            List<Keyframe> kfs = new ArrayList<>(p.frames);
            Keyframe last = kfs.get(kfs.size() - 1);
            if (last.time < TOTAL_DUR) {
                kfs.add(new Keyframe(TOTAL_DUR, last.file, last.rank, last.visible, false));
            }

            for (int i = 0; i < kfs.size(); i++) {
                Keyframe kf = kfs.get(i);
                double[] pos = projectSquareCenter(kf.file, kf.rank);
                double pScale = (pos[2] / refScale) * 1.02;
                double yPos = pos[1] - (kf.hop ? 16.0 : 0.0);
                if (i > 0) {
                    txVals.append("; "); scVals.append("; "); ktVals.append("; "); opVals.append("; ");
                }
                txVals.append(f1(pos[0])).append(",").append(f1(yPos));
                scVals.append(f3(pScale)).append(",").append(f3(pScale));
                ktVals.append(String.format(Locale.US, "%.4f", Math.min(1.0, kf.time / TOTAL_DUR)));
                opVals.append(kf.visible ? "1" : "0");
            }

            String symbolId = (p.side == ColorSide.WHITE ? "w_" : "b_") + p.type.name();
            s.append("<g>");
            s.append("<animateTransform attributeName=\"transform\" type=\"translate\" values=\"").append(txVals)
             .append("\" keyTimes=\"").append(ktVals).append("\" calcMode=\"linear\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>");
            if (kfs.size() > 2) {
                s.append("<animate attributeName=\"opacity\" values=\"").append(opVals)
                 .append("\" keyTimes=\"").append(ktVals).append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>");
            }
            s.append("<g><animateTransform attributeName=\"transform\" type=\"scale\" values=\"").append(scVals)
             .append("\" keyTimes=\"").append(ktVals).append("\" calcMode=\"linear\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>");
            s.append("<use href=\"#").append(symbolId).append("\"/>");
            s.append("</g></g>");
        }

        // Capture Burst Sparkles whenever a piece is captured
        for (MoveRecord m : match.moves) {
            if (m.capturedPiece != null) {
                double[] cp = projectSquareCenter(m.tf, m.tr);
                double tHit = (m.ply - 1) * PLY_DUR + MOVE_DUR;
                double k0 = Math.max(0.0, (tHit - 0.02) / TOTAL_DUR);
                double k1 = Math.min(0.998, (tHit + 0.35) / TOTAL_DUR);
                String kt = String.format(Locale.US, "0; %.4f; %.4f; %.4f; 1", k0, (k0 + k1) * 0.5, k1);
                String[] spCols = {"#38BDF8", "#FBBF24", "#C084FC", "#F43F5E"};
                double[][] dirs = {{-14,-18}, {14,-16}, {-16,4}, {16,4}};
                for (int i = 0; i < 4; i++) {
                    double sx = cp[0], sy = cp[1] - 10;
                    double ex = sx + dirs[i][0], ey = sy + dirs[i][1];
                    s.append("<circle r=\"2.8\" fill=\"").append(spCols[i]).append("\" opacity=\"0\">")
                     .append("<animate attributeName=\"cx\" values=\"").append(f1(sx)).append(";").append(f1(sx)).append(";").append(f1(ex)).append(";").append(f1(ex)).append(";").append(f1(sx))
                     .append("\" keyTimes=\"").append(kt).append("\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>")
                     .append("<animate attributeName=\"cy\" values=\"").append(f1(sy)).append(";").append(f1(sy)).append(";").append(f1(ey)).append(";").append(f1(ey)).append(";").append(f1(sy))
                     .append("\" keyTimes=\"").append(kt).append("\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>")
                     .append("<animate attributeName=\"opacity\" values=\"0;0;1;0;0\" keyTimes=\"").append(kt).append("\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>")
                     .append("</circle>");
                }
            }
        }

        // ==================== RIGHT SIDE LIVE TELEMETRY HUD ====================
        s.append("<rect x=\"576\" y=\"26\" width=\"358\" height=\"388\" rx=\"14\" fill=\"#080E1B\" stroke=\"#1E293B\" stroke-width=\"1.2\"/>");
        s.append("<text x=\"598\" y=\"54\" font-family=\"").append(FONT_MONO).append("\" font-size=\"10.5\" font-weight=\"700\" letter-spacing=\"1.2\" fill=\"#38BDF8\">AUTO-CHESS ENGINE  &#xB7;  PARIS 1858</text>");
        s.append("<text x=\"598\" y=\"78\" font-family=\"").append(FONT_SANS).append("\" font-size=\"18\" font-weight=\"700\" fill=\"#F8FAFC\">Paul Morphy's Opera Game</text>");
        s.append("<line x1=\"598\" y1=\"92\" x2=\"912\" y2=\"92\" stroke=\"#1E293B\"/>");

        // Player Cards
        s.append("<rect x=\"598\" y=\"106\" width=\"150\" height=\"52\" rx=\"8\" fill=\"#0B1526\" stroke=\"#38BDF8\" stroke-opacity=\"0.4\"/>");
        s.append("<circle cx=\"614\" cy=\"124\" r=\"4.5\" fill=\"#F8FAFC\" stroke=\"#38BDF8\" stroke-width=\"1.2\"/>");
        s.append("<text x=\"626\" y=\"128\" font-family=\"").append(FONT_MONO).append("\" font-size=\"10\" font-weight=\"700\" fill=\"#38BDF8\">WHITE</text>");
        s.append("<text x=\"614\" y=\"146\" font-family=\"").append(FONT_SANS).append("\" font-size=\"13\" font-weight=\"600\" fill=\"#F1F5F9\">Paul Morphy</text>");

        s.append("<rect x=\"762\" y=\"106\" width=\"150\" height=\"52\" rx=\"8\" fill=\"#110E24\" stroke=\"#A855F7\" stroke-opacity=\"0.4\"/>");
        s.append("<circle cx=\"778\" cy=\"124\" r=\"4.5\" fill=\"#1E1B4B\" stroke=\"#A855F7\" stroke-width=\"1.2\"/>");
        s.append("<text x=\"790\" y=\"128\" font-family=\"").append(FONT_MONO).append("\" font-size=\"10\" font-weight=\"700\" fill=\"#C084FC\">BLACK</text>");
        s.append("<text x=\"778\" y=\"146\" font-family=\"").append(FONT_SANS).append("\" font-size=\"13\" font-weight=\"600\" fill=\"#F1F5F9\">Duke / Isouard</text>");

        // Live Move Ticker Box
        s.append("<rect x=\"598\" y=\"174\" width=\"314\" height=\"96\" rx=\"10\" fill=\"#050811\" stroke=\"#1E293B\"/>");
        s.append("<text x=\"614\" y=\"196\" font-family=\"").append(FONT_MONO).append("\" font-size=\"9.5\" font-weight=\"700\" letter-spacing=\"1.1\" fill=\"#64748B\">LIVE MOVE STREAM</text>");

        for (MoveRecord m : match.moves) {
            double tStart = (m.ply - 1) * PLY_DUR;
            double tEnd = (m.ply < PLIES) ? m.ply * PLY_DUR : TOTAL_DUR;
            String kt = (m.ply == 1)
                ? String.format(Locale.US, "0; %.4f; %.4f; 1", tEnd / TOTAL_DUR - 0.001, tEnd / TOTAL_DUR)
                : (m.ply == PLIES
                    ? String.format(Locale.US, "0; %.4f; %.4f; 1", tStart / TOTAL_DUR - 0.001, tStart / TOTAL_DUR)
                    : String.format(Locale.US, "0; %.4f; %.4f; %.4f; %.4f; 1",
                        tStart / TOTAL_DUR - 0.001, tStart / TOTAL_DUR, tEnd / TOTAL_DUR - 0.001, tEnd / TOTAL_DUR));
            String op = (m.ply == 1) ? "1; 1; 0; 0" : (m.ply == PLIES ? "0; 0; 1; 1" : "0; 0; 1; 1; 0; 0");
            String moveCol = m.isMate ? "#EF4444" : (m.movedPiece.side == ColorSide.WHITE ? "#38BDF8" : "#C084FC");
            String tagCol = m.isMate ? "#FCA5A5" : (m.isCheck ? "#FBBF24" : "#10B981");

            s.append("<g opacity=\"0\">");
            s.append("<animate attributeName=\"opacity\" values=\"").append(op).append("\" keyTimes=\"").append(kt)
             .append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>");
            s.append("<text x=\"614\" y=\"228\" font-family=\"").append(FONT_MONO).append("\" font-size=\"22\" font-weight=\"800\" fill=\"")
             .append(moveCol).append("\">").append(m.san).append("</text>");
            s.append("<text x=\"614\" y=\"252\" font-family=\"").append(FONT_MONO).append("\" font-size=\"11\" font-weight=\"700\" fill=\"")
             .append(tagCol).append("\">").append(m.tag).append("</text>");
            s.append("<text x=\"896\" y=\"196\" text-anchor=\"end\" font-family=\"").append(FONT_MONO).append("\" font-size=\"10\" font-weight=\"700\" fill=\"#94A3B8\">")
             .append("PLY ").append(m.ply).append(" / ").append(PLIES).append("</text>");
            s.append("</g>");
        }

        // Static Key Sequence Summary below ticker
        s.append("<text x=\"598\" y=\"296\" font-family=\"").append(FONT_MONO).append("\" font-size=\"10\" font-weight=\"700\" letter-spacing=\"1.0\" fill=\"#64748B\">TACTICAL FINISH</text>");
        s.append("<g font-family=\"").append(FONT_MONO).append("\" font-size=\"11\" fill=\"#94A3B8\">");
        s.append("<text x=\"598\" y=\"318\">10. <tspan fill=\"#38BDF8\">Nxb5!</tspan> cxb5   12. <tspan fill=\"#38BDF8\">O-O-O</tspan> Rd8</text>");
        s.append("<text x=\"598\" y=\"337\">13. <tspan fill=\"#38BDF8\">Rxd7!!</tspan> Rxd7  15. <tspan fill=\"#38BDF8\">Bxd7+</tspan> Nxd7</text>");
        s.append("<text x=\"598\" y=\"356\">16. <tspan fill=\"#FBBF24\" font-weight=\"700\">Qb8+!!</tspan> Nxb8  17. <tspan fill=\"#EF4444\" font-weight=\"700\">Rd8#</tspan> (1-0)</text>");
        s.append("</g>");

        // Match Progress Bar
        s.append("<rect x=\"598\" y=\"378\" width=\"314\" height=\"6\" rx=\"3\" fill=\"#0F172A\"/>");
        double kEndMove = (PLIES * PLY_DUR) / TOTAL_DUR;
        s.append("<rect x=\"598\" y=\"378\" width=\"0\" height=\"6\" rx=\"3\" fill=\"#38BDF8\">")
         .append("<animate attributeName=\"width\" values=\"0; 314; 314; 0\" keyTimes=\"0; ")
         .append(String.format(Locale.US, "%.4f; 0.995; 1", kEndMove)).append("\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/>")
         .append("</rect>");

        // Checkmate Victory Overlay Banner cleanly aligned in top-right of Tactical Finish header (zero text overlap)
        s.append("<rect x=\"758\" y=\"280\" width=\"154\" height=\"24\" rx=\"6\" fill=\"#450A0A\" stroke=\"#EF4444\" stroke-width=\"1.2\" opacity=\"0\">")
         .append("<animate attributeName=\"opacity\" values=\"0; 0; 1; 1\" keyTimes=\"").append(mateKt)
         .append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/></rect>");
        s.append("<text x=\"835\" y=\"296\" text-anchor=\"middle\" font-family=\"").append(FONT_MONO).append("\" font-size=\"10.8\" font-weight=\"800\" fill=\"#FECACA\" opacity=\"0\">CHECKMATE! 1-0")
         .append("<animate attributeName=\"opacity\" values=\"0; 0; 1; 1\" keyTimes=\"").append(mateKt)
         .append("\" calcMode=\"discrete\" dur=\"").append(durStr).append("\" repeatCount=\"indefinite\"/></text>");

        s.append("<rect x=\"1\" y=\"1\" width=\"958\" height=\"438\" rx=\"15\" fill=\"none\" stroke=\"#1E293B\" stroke-width=\"1.3\"/>");
        s.append("</g></svg>");

        var dbFactory = javax.xml.parsers.DocumentBuilderFactory.newInstance();
        dbFactory.setNamespaceAware(true);
        dbFactory.newDocumentBuilder().parse(new ByteArrayInputStream(s.toString().getBytes(StandardCharsets.UTF_8)));
        Files.writeString(Path.of(OUT_PATH), s.toString(), StandardCharsets.UTF_8);
        System.out.println("Generated & XML-verified chess-game.svg (" + s.length() + " bytes)");
    }

    public static void main(String[] args) throws Exception {
        MatchState match = new MatchState();
        generateChessSvg(match);
    }
}

<?php
$t0 = microtime(true);
$db = new PDO('sqlite:/tmp/e4.db');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec('CREATE TABLE gene (id INTEGER PRIMARY KEY, name TEXT, cluster INTEGER, score REAL)');
$db->exec('CREATE TABLE cluster (id INTEGER PRIMARY KEY, label TEXT)');
$ins = $db->prepare('INSERT INTO gene (name, cluster, score) VALUES (?, ?, ?)');
$db->beginTransaction();
for ($i = 1; $i <= 1000; $i++) { $ins->execute(array('sll' . sprintf('%04d', $i), $i % 10, ($i % 97) / 97.0)); }
for ($c = 0; $c < 10; $c++) { $db->exec("INSERT INTO cluster VALUES ($c, 'C$c')"); }
$db->commit();
$n = $db->query('SELECT COUNT(*) FROM gene')->fetchColumn();
$st = $db->prepare('SELECT name, score FROM gene WHERE name LIKE ? ORDER BY score DESC, name LIMIT 3'); $st->execute(array($_GET['p'] . '%')); $top = $st->fetchAll(PDO::FETCH_ASSOC);
$grp = $db->query('SELECT c.label, COUNT(g.id) AS n FROM cluster c JOIN gene g ON g.cluster = c.id GROUP BY c.label ORDER BY c.label LIMIT 3')->fetchAll(PDO::FETCH_ASSOC);
echo '<html><body><h1>PHP ' . PHP_VERSION . ' / SQLite ' . $db->getAttribute(PDO::ATTR_SERVER_VERSION) . '</h1>';
echo '<p>uri=' . htmlspecialchars($_SERVER['REQUEST_URI']) . ' method=' . $_SERVER['REQUEST_METHOD'] . '</p>'; echo '<p>pdo_sqlite=' . (extension_loaded('pdo_sqlite') ? 'yes' : 'no') . ' mysqli=' . (extension_loaded('mysqli') ? 'yes' : 'no') . '</p>';
echo "<p id=q1>count=$n</p><ul id=q2>";
foreach ($top as $r) { echo '<li>' . htmlspecialchars($r['name']) . ' ' . round($r['score'], 3) . '</li>'; }
echo '</ul><ul id=q3>';
foreach ($grp as $r) { echo '<li>' . $r['label'] . '=' . $r['n'] . '</li>'; }
echo '</ul><p>php_ms=' . round((microtime(true) - $t0) * 1000, 1) . '</p></body></html>';

<?php

class controllerInstantBuilder extends cmsFrontend {

    public $useOptions = true;

    public function getRuntimeOptions() {
        $defaults = modelInstantBuilder::getDefaultOptions();
        $current = is_array($this->options) ? $this->options : [];

        return array_replace_recursive($defaults, $current);
    }

}
